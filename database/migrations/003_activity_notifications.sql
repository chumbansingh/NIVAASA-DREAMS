\set ON_ERROR_STOP on
BEGIN;
CREATE TABLE activity_logs (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id INTEGER,
 actor_role VARCHAR(20) NOT NULL CHECK (actor_role IN ('guest','client','engineer','admin')),
 action VARCHAR(30) NOT NULL CHECK (action IN ('created','updated','deleted','login')),
 entity_type VARCHAR(40) NOT NULL,
 entity_id INTEGER NOT NULL,
 changed_fields TEXT[] NOT NULL DEFAULT '{}',
 previous_state JSONB NOT NULL DEFAULT '{}',
 current_state JSONB NOT NULL DEFAULT '{}',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Deliberately no actor or entity FK: history survives deletion of source records.
CREATE INDEX activity_logs_actor_idx ON activity_logs(actor_id,id DESC);
CREATE INDEX activity_logs_entity_idx ON activity_logs(entity_type,entity_id,id DESC);
CREATE TABLE notifications (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 event VARCHAR(50) NOT NULL,
 entity_type VARCHAR(40) NOT NULL,
 entity_id INTEGER NOT NULL,
 title VARCHAR(150) NOT NULL,
 message VARCHAR(500) NOT NULL,
 read_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX notifications_user_idx ON notifications(user_id,id DESC);
CREATE INDEX notifications_unread_idx ON notifications(user_id,id DESC) WHERE read_at IS NULL;

-- Notifications are generated only by audited application transactions.
CREATE FUNCTION nivaasa_notify(recipient INTEGER, event_key TEXT, entity TEXT,
 record_id INTEGER, heading TEXT, body TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO notifications(user_id,event,entity_type,entity_id,title,message)
 SELECT id,event_key,entity,record_id,heading,body FROM users WHERE id=recipient AND is_active;
END;
$$;
CREATE FUNCTION nivaasa_notify_admins(event_key TEXT, entity TEXT, record_id INTEGER,
 heading TEXT, body TEXT, excluded_actor INTEGER) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO notifications(user_id,event,entity_type,entity_id,title,message)
 SELECT id,event_key,entity,record_id,heading,body FROM users
 WHERE role='admin' AND is_active AND id IS DISTINCT FROM excluded_actor;
END;
$$;
-- Only these state values are persisted; personal details and free text are never stored.
CREATE FUNCTION nivaasa_audit_state(row_value JSONB) RETURNS JSONB LANGUAGE sql IMMUTABLE AS $$
 SELECT COALESCE(jsonb_object_agg(key,value),'{}'::jsonb)
 FROM jsonb_each(row_value) WHERE key IN ('role','is_active','is_published','is_read','status',
 'assignment_status','decision','engineer_id','consultation_id','starts_at','ends_at','ended_at')
$$;
CREATE FUNCTION nivaasa_record_change() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
 before_row JSONB := '{}'::jsonb;
 after_row JSONB := '{}'::jsonb;
 row_data JSONB;
 actor INTEGER;
 actor_kind TEXT;
 record_id INTEGER;
 fields TEXT[] := '{}';
 operation TEXT;
 owner_id INTEGER;
 event_key TEXT;
 heading TEXT;
 body TEXT;
 schedule_changed BOOLEAN := false;
BEGIN
 IF current_setting('nivaasa.audit_enabled', true) IS DISTINCT FROM 'on' THEN RETURN NULL; END IF;
 actor := NULLIF(current_setting('nivaasa.actor_id', true),'')::integer;
 actor_kind := COALESCE(NULLIF(current_setting('nivaasa.actor_role',true),''),'guest');
 IF TG_OP <> 'INSERT' THEN before_row := to_jsonb(OLD); END IF;
 IF TG_OP <> 'DELETE' THEN after_row := to_jsonb(NEW); END IF;
 row_data := CASE WHEN TG_OP='DELETE' THEN before_row ELSE after_row END;
 record_id := CASE WHEN TG_TABLE_NAME='engineer_profiles' THEN (row_data->>'user_id')::integer ELSE (row_data->>'id')::integer END;
 operation := CASE TG_OP WHEN 'INSERT' THEN 'created' WHEN 'UPDATE' THEN 'updated' ELSE 'deleted' END;
 IF TG_OP='UPDATE' THEN
   SELECT COALESCE(array_agg(k ORDER BY k),'{}'::text[]) INTO fields
   FROM jsonb_object_keys(after_row) AS keys(k)
   WHERE k NOT IN ('updated_at','password_hash') AND (before_row->k) IS DISTINCT FROM (after_row->k);
   IF cardinality(fields)=0 THEN RETURN NULL; END IF;
 END IF;
 IF TG_TABLE_NAME='users' AND TG_OP='INSERT' AND actor IS NULL AND after_row->>'role'='client' THEN
   actor := record_id; actor_kind := 'client';
 END IF;
 INSERT INTO activity_logs(actor_id,actor_role,action,entity_type,entity_id,changed_fields,previous_state,current_state)
 VALUES(actor,actor_kind,operation,TG_TABLE_NAME,record_id,fields,nivaasa_audit_state(before_row),nivaasa_audit_state(after_row));
 IF TG_TABLE_NAME='messages' AND TG_OP='INSERT' THEN
   PERFORM nivaasa_notify_admins('message.received','messages',record_id,'New contact message','A new contact enquiry is available in the inbox.',actor);
 ELSIF TG_TABLE_NAME='consultations' THEN
   owner_id := (row_data->>'user_id')::integer;
   IF TG_OP='INSERT' THEN
     PERFORM nivaasa_notify_admins('consultation.received','consultations',record_id,'New consultation request','A consultation is awaiting review.',actor);
     PERFORM nivaasa_notify(owner_id,'consultation.received','consultations',record_id,'Request received','Your consultation request has been submitted.');
   ELSIF TG_OP='UPDATE' AND before_row->>'status' IS DISTINCT FROM after_row->>'status' THEN
     PERFORM nivaasa_notify(owner_id,'consultation.status_changed','consultations',record_id,'Consultation updated','Your consultation status has changed to ' || (after_row->>'status') || '.');
   END IF;
 ELSIF TG_TABLE_NAME='appointments' AND TG_OP IN ('INSERT','UPDATE') THEN
   SELECT user_id INTO owner_id FROM consultations WHERE id=(after_row->>'consultation_id')::integer;
   IF TG_OP='UPDATE' THEN
     schedule_changed := before_row->>'starts_at' IS DISTINCT FROM after_row->>'starts_at'
                         OR before_row->>'ends_at' IS DISTINCT FROM after_row->>'ends_at';
   END IF;
   IF TG_OP='INSERT' THEN
     event_key:='appointment.scheduled'; heading:='Appointment proposed'; body:='An appointment time has been proposed. View your appointment for details.';
   ELSIF after_row->>'status'='cancelled' AND before_row->>'status' IS DISTINCT FROM after_row->>'status' THEN
     event_key:='appointment.cancelled'; heading:='Appointment cancelled'; body:='An appointment has been cancelled.';
   ELSIF after_row->>'status'='completed' AND before_row->>'status' IS DISTINCT FROM after_row->>'status' THEN
     event_key:='appointment.completed'; heading:='Appointment completed'; body:='An appointment has been marked completed.';
   ELSIF after_row->>'assignment_status'='rejected' AND before_row->>'assignment_status' IS DISTINCT FROM after_row->>'assignment_status' THEN
     event_key:='appointment.rejected'; heading:='Appointment awaiting reassignment'; body:='The assigned professional is unavailable. The consultation remains open.';
   ELSIF after_row->>'status'='confirmed' AND before_row->>'status' IS DISTINCT FROM after_row->>'status' THEN
     event_key:='appointment.confirmed'; heading:='Appointment confirmed'; body:='Your appointment has been confirmed. View the meeting details.';
   ELSIF schedule_changed THEN
     event_key:='appointment.rescheduled'; heading:='Appointment rescheduled'; body:='The proposed appointment time has changed.';
   ELSIF before_row->>'engineer_id' IS DISTINCT FROM after_row->>'engineer_id' THEN
     event_key:='appointment.assigned'; heading:='Appointment assignment updated'; body:='Your appointment assignment has changed.';
   END IF;
   IF event_key IS NOT NULL THEN
     PERFORM nivaasa_notify(owner_id,event_key,'appointments',record_id,heading,body);
     IF actor_kind='engineer' THEN
       PERFORM nivaasa_notify_admins(event_key,'appointments',record_id,heading,body,actor);
     END IF;
     IF actor_kind='admin' AND after_row->>'engineer_id' IS NOT NULL THEN
       PERFORM nivaasa_notify((after_row->>'engineer_id')::integer,event_key,'appointments',record_id,heading,
          CASE WHEN after_row->>'assignment_status'='pending' AND after_row->>'status'='scheduled'
            THEN 'You have an appointment request to review.' ELSE body END);
     END IF;
     IF TG_OP='UPDATE' AND actor_kind='admin' AND before_row->>'engineer_id' IS DISTINCT FROM after_row->>'engineer_id' THEN
       PERFORM nivaasa_notify((before_row->>'engineer_id')::integer,'appointment.reassigned','appointments',record_id,'Assignment withdrawn','This appointment is no longer assigned to you.');
     END IF;
   END IF;
 END IF;
 RETURN NULL;
END;
$$;
CREATE TRIGGER audit_users AFTER INSERT OR UPDATE OR DELETE ON users FOR EACH ROW EXECUTE FUNCTION nivaasa_record_change();
CREATE TRIGGER audit_engineer_profiles AFTER INSERT OR UPDATE OR DELETE ON engineer_profiles FOR EACH ROW EXECUTE FUNCTION nivaasa_record_change();
CREATE TRIGGER audit_services AFTER INSERT OR UPDATE OR DELETE ON services FOR EACH ROW EXECUTE FUNCTION nivaasa_record_change();
CREATE TRIGGER audit_projects AFTER INSERT OR UPDATE OR DELETE ON projects FOR EACH ROW EXECUTE FUNCTION nivaasa_record_change();
CREATE TRIGGER audit_consultations AFTER INSERT OR UPDATE OR DELETE ON consultations FOR EACH ROW EXECUTE FUNCTION nivaasa_record_change();
CREATE TRIGGER audit_appointments AFTER INSERT OR UPDATE OR DELETE ON appointments FOR EACH ROW EXECUTE FUNCTION nivaasa_record_change();
CREATE TRIGGER audit_assignments AFTER INSERT OR UPDATE OR DELETE ON appointment_assignments FOR EACH ROW EXECUTE FUNCTION nivaasa_record_change();
CREATE TRIGGER audit_messages AFTER INSERT OR UPDATE OR DELETE ON messages FOR EACH ROW EXECUTE FUNCTION nivaasa_record_change();
COMMIT;