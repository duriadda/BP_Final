/**
 * 서비스 규칙 위반(잘못된 입력, 허용되지 않는 상태 변경 등).
 * 문구를 그대로 사용자에게 보여줘도 되도록 작성한다.
 */
export class RuleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RuleError'
  }
}

/** 서비스 규칙 위반이면 그 문구를, 그 외(네트워크·권한 등)는 fallback 문구를 돌려준다. */
export function toUserMessage(error: unknown, fallback: string): string {
  return error instanceof RuleError ? error.message : fallback
}
