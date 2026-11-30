import type { RequestRecord } from './request-model';

/** Room occupancy is distinct from the retry count of any individual request. */
export function readRoomExposure(current: RequestRecord, records: readonly RequestRecord[]) {
  const openRequestCount = new Set([current.targetKey, ...records.map(item => item.targetKey)]).size;
  const holdingCup = current.refreshmentTakenAtAttempt === current.attemptCount;
  return {
    openRequestCount,
    aftercareAvailable: current.attemptCount >= 2 || openRequestCount >= 2 || holdingCup,
    stage: openRequestCount >= 5 ? 'extended'
      : openRequestCount >= 3 ? 'waiting'
      : openRequestCount >= 2 ? 'authorized' : 'initial',
  } as const;
}
