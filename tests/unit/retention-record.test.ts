import {describe,it,expect} from 'vitest';
import {createRequestRecord,isRequestRecord,markReturned} from '../../src/domain/request-model';
describe('optional physical interactions on legacy request records',()=>{
  const base=createRequestRecord({id:'physical-record-0001',targetKey:'t-physical',displayTarget:'/missing',now:1});
  it('accepts old records and carries physical history across a real retry',()=>{
    expect(isRequestRecord(base)).toBe(true);
    const record={...base,disposalRefusals:2,refreshmentTakenAtAttempt:1};
    const returned=markReturned(record,1,2);
    expect(returned.attemptCount).toBe(2);
    expect(returned.disposalRefusals).toBe(2);
    expect(returned.refreshmentTakenAtAttempt).toBe(1);
    expect(isRequestRecord(returned)).toBe(true);
  });
  it('preserves a valid identity at the counter limit',()=>{
    const returned=markReturned({...base,attemptCount:1_000_000},1_000_000,2);
    expect(returned.id).toBe(base.id);
    expect(returned.attemptCount).toBe(1_000_000);
    expect(isRequestRecord(returned)).toBe(true);
  });
  it('rejects impossible or malformed physical state',()=>{
    for(const disposalRefusals of [-1,100,1.5,NaN,'1']) expect(isRequestRecord({...base,disposalRefusals})).toBe(false);
    for(const refreshmentTakenAtAttempt of [-1,0,2,1.5,'1']) expect(isRequestRecord({...base,refreshmentTakenAtAttempt})).toBe(false);
  });
});
