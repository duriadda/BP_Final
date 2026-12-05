import { RuleError } from './RuleError'
import type { TransactionStatus } from './transaction'

/**
 * 거래 상태별 동작(State 패턴).
 *
 * 상태에 따라 "수정할 수 있는지", "정산·취소할 수 있는지", "합계에 들어가는지"가 달라진다.
 * 이 판단을 if/switch 로 서비스·화면 곳곳에 흩어 두는 대신 상태 객체 하나에 모은다.
 * 상태를 추가하거나 규칙을 바꿀 때는 이 파일만 고치면 되고, 화면은 상태 객체가 알려주는 대로 버튼을 보여준다.
 *
 *   정산 대기 ──정산──▶ 정산 완료
 *       │                 │
 *      취소              취소
 *       ▼                 ▼
 *     취소됨 ◀────────────┘   (취소됨은 더 이상 바꿀 수 없다)
 *
 * 같은 전이 규칙을 firestore.rules 에서도 검사한다.
 */
export interface TransactionState {
  readonly status: TransactionStatus
  readonly label: string
  /** 금액·날짜·내용·항목을 고칠 수 있는가 */
  readonly canEdit: boolean
  readonly canSettle: boolean
  readonly canCancel: boolean
  /** 수입·지출 합계와 예산 집행액에 포함하는가 */
  readonly countsInTotals: boolean
  /** 정산 완료 처리 후의 상태. 허용되지 않으면 RuleError. */
  settle(): TransactionStatus
  /** 취소 처리 후의 상태. 허용되지 않으면 RuleError. */
  cancel(): TransactionStatus
}

class PendingState implements TransactionState {
  readonly status = 'pending'
  readonly label = '정산 대기'
  readonly canEdit = true
  readonly canSettle = true
  readonly canCancel = true
  readonly countsInTotals = true

  settle(): TransactionStatus {
    return 'settled'
  }

  cancel(): TransactionStatus {
    return 'canceled'
  }
}

/** 영수증 확인까지 끝난 거래. 내용을 고칠 수 없고, 잘못됐다면 취소한 뒤 새로 기록한다. */
class SettledState implements TransactionState {
  readonly status = 'settled'
  readonly label = '정산 완료'
  readonly canEdit = false
  readonly canSettle = false
  readonly canCancel = true
  readonly countsInTotals = true

  settle(): TransactionStatus {
    throw new RuleError('이미 정산 완료된 거래입니다.')
  }

  cancel(): TransactionStatus {
    return 'canceled'
  }
}

/** 취소된 거래. 기록은 남기되 합계에서 빠지고 더 이상 바꿀 수 없다. */
class CanceledState implements TransactionState {
  readonly status = 'canceled'
  readonly label = '취소됨'
  readonly canEdit = false
  readonly canSettle = false
  readonly canCancel = false
  readonly countsInTotals = false

  settle(): TransactionStatus {
    throw new RuleError('취소된 거래는 정산할 수 없습니다.')
  }

  cancel(): TransactionStatus {
    throw new RuleError('이미 취소된 거래입니다.')
  }
}

// 상태 객체는 내부 값이 없으므로 하나씩만 만들어 공유한다.
const STATES: Record<TransactionStatus, TransactionState> = {
  pending: new PendingState(),
  settled: new SettledState(),
  canceled: new CanceledState(),
}

export function stateOf(status: TransactionStatus): TransactionState {
  return STATES[status]
}

/** 상태 필터 등에서 순서대로 보여줄 때 쓴다. */
export const TRANSACTION_STATES: readonly TransactionState[] = [STATES.pending, STATES.settled, STATES.canceled]
