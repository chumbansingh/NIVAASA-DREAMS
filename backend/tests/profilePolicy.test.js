import test from 'node:test';
import assert from 'node:assert/strict';
import { registerSchema, loginSchema } from '../validators/authValidator.js';
import { createEngineerSchema } from '../validators/engineerValidator.js';
import { createMessageSchema } from '../validators/messageValidator.js';
import { createConsultationSchema } from '../validators/consultationValidator.js';
import { updateProfileSchema, changeEmailSchema } from '../validators/userValidator.js';
import { validProfilePhoto } from '../validators/profilePhoto.js';
import { samplePhoto } from './fixtures/profilePhoto.js';
const email='test.person@gmail.com', password='Only-test-password-123';
const checkers=[
  x=>registerSchema.safeParse({full_name:'Test Person',email,password,...x}).success,
  x=>createEngineerSchema.safeParse({full_name:'Test Person',email,password,discipline:'Civil',...x}).success,
  x=>createMessageSchema.safeParse({name:'Test Person',email,message:'Question',...x}).success,
  x=>createConsultationSchema.safeParse({full_name:'Test Person',email,...x}).success,
];
test('Gmail-only policy is enforced in every entry-point schema, while legacy sign-in remains compatible',()=>{
  for(const bad of ['apple@ggggg.com','abc@gml.com','abc@gmil.com','abc@gmail.com.evil.com','abc@@gmail.com','a..b@gmail.com','abc@googlemail.com','abc@gmail.con']){
    for(const check of checkers)assert.equal(check({email:bad}),false,bad);
    assert.equal(changeEmailSchema.safeParse({email:bad,current_password:password}).success,false,bad);
  }
  for(const check of checkers)assert.equal(check({email:' Test.Person+job@GMAIL.COM '}),true);
  assert.equal(loginSchema.safeParse({email:'apple@ggggg.com',password}).success,true);
});
test('ten-digit phone rules reject prefixes, spaces, letters, extra digits and non-string input',()=>{
  for(const bad of ['123456789','12345678901','+9779800000000','98000 00000','9800000000\n',' 9800000000','98000000ab','९८००००००००','',9800000000]){
    for(const check of checkers)assert.equal(check({phone:bad}),false,JSON.stringify(bad));
    assert.equal(updateProfileSchema.safeParse({phone:bad}).success,false);
  }
  for(const check of checkers)assert.equal(check({phone:'9800000000'}),true);
  assert.equal(updateProfileSchema.safeParse({phone:null}).success,true);
});
test('profile patch supports nullable optional information and rejects mass assignment',()=>{
  const valid={full_name:' Test Person ',phone:'9800000000',gender:'female',bio:'Hello\nWorld',location:'Biratnagar',profile_photo:samplePhoto};
  assert.equal(updateProfileSchema.parse(valid).full_name,'Test Person');
  for(const field of [{role:'admin'},{id:2},{is_active:true},{email},{password_hash:'x'},{gender:'invalid'},{bio:'x'.repeat(501)},{location:'x'.repeat(151)},{bio:'\u0000'},{profile_photo:'https://example.com/p.jpg'}])assert.equal(updateProfileSchema.safeParse(field).success,false,JSON.stringify(field));
  assert.equal(updateProfileSchema.safeParse({gender:null,bio:null,location:null,profile_photo:null}).success,true);
  assert.equal(changeEmailSchema.safeParse({email}).success,false);
});
test('photo validation accepts a small JPEG and rejects other media, malformed and oversized data',()=>{
  assert.equal(validProfilePhoto(samplePhoto),true);
  for(const bad of ['data:image/svg+xml;base64,PHN2Zz4=','data:image/png;base64,AAAA','data:image/jpeg;base64,AAAA',samplePhoto+'A', 'data:image/jpeg;base64,'+'A'.repeat(60004)]) assert.equal(validProfilePhoto(bad),false);
  const data=Buffer.from(samplePhoto.split(',')[1],'base64');const frame=data.indexOf(Buffer.from([0xff,0xc0]));assert.ok(frame>0);data.writeUInt16BE(257,frame+5);assert.equal(validProfilePhoto('data:image/jpeg;base64,'+data.toString('base64')),false);
});
