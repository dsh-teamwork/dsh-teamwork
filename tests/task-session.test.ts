import {expect,test} from 'vitest';
import {taskProjection,stepProjection,stepTarget} from '../src/task-session.js';
test('failure details never enter the summary projection',()=>{
  const state=taskProjection.init();
  const next=taskProjection.apply(state,{type:'turn/end',data:{turn:1,reason:{kind:'error',error:{code:'RATE_LIMIT',message:'private upstream diagnostics'}}}} as never);
  expect(next.failureCode).toBe('RATE_LIMIT');expect(JSON.stringify(next)).not.toContain('private');
});
test('a running turn counts its tool calls and names the latest target, and an ended turn clears it',()=>{
  const call=(name:string,args:unknown)=>({type:'tool/call',data:{turn:2,step:1,callId:name,name,arguments:typeof args==='string' ? args : JSON.stringify(args)}}) as never;
  let state=stepProjection.apply(stepProjection.init(),{type:'turn/start',data:{turn:2}} as never);
  state=stepProjection.apply(state,call('bash',{command:'pnpm test --filter console\nrm -rf later'}));
  state=stepProjection.apply(state,call('edit',{path:'server/relay/relay_test.go',old_string:'secret contents'}));
  expect(state).toEqual({turn:2,count:2,tool:'edit',target:'server/relay/relay_test.go'});
  expect(JSON.stringify(state)).not.toContain('secret');
  expect(stepProjection.apply(state,{type:'user/message',data:{}} as never)).toBe(state);
  expect(stepProjection.apply(state,{type:'turn/end',data:{turn:2,reason:{kind:'completed'}}} as never)).toEqual({turn:2,count:0,tool:'',target:''});
  expect(stepProjection.apply(state,{type:'turn/start',data:{turn:3}} as never)).toEqual({turn:3,count:0,tool:'',target:''});
});
test('a step names only the first line of what it works on, and nothing for arguments it cannot read',()=>{
  expect(stepTarget(JSON.stringify({command:'git status\ngit push'}))).toBe('git status');
  expect(stepTarget(JSON.stringify({query:'x'.repeat(500)}))).toHaveLength(120);
  expect(stepTarget(JSON.stringify({content:'file body'}))).toBe('');
  expect(stepTarget('not json')).toBe('');
});

test('leaves the task empty for a message without text, so the phone titles it in its own language',()=>{
  const image={type:'user/message',data:{source:{kind:'user'},content:[{type:'image'}]}} as never;
  expect(taskProjection.apply(taskProjection.init(),image).task).toBe('');
  const text={type:'user/message',data:{source:{kind:'user'},content:[{type:'text',text:'Fix the build'}]}} as never;
  expect(taskProjection.apply(taskProjection.init(),text).task).toBe('Fix the build');
});
