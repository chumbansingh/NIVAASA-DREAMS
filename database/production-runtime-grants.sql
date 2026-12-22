\set ON_ERROR_STOP on
-- Run as database owner after all migrations. Pass -v runtime_role=nivaasa_runtime.
BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"runtime_role";
-- Dedicated runtime role must not inherit owner privileges or own application objects.
GRANT SELECT ON ALL TABLES IN SCHEMA public TO :"runtime_role";
GRANT INSERT, UPDATE ON public.users, public.engineer_profiles, public.services,
  public.projects, public.consultations, public.appointments, public.appointment_assignments,
  public.messages, public.notifications TO :"runtime_role";
GRANT DELETE ON public.projects, public.messages TO :"runtime_role";
GRANT INSERT ON public.activity_logs TO :"runtime_role";
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO :"runtime_role";
-- Audit triggers use invoker permissions and need INSERT, but the API does not edit history.
REVOKE UPDATE, DELETE, TRUNCATE ON public.activity_logs FROM :"runtime_role";
COMMIT;
