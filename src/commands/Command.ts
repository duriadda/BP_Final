/**
 * 사용자 작업 하나를 객체로 표현한다(Command 패턴).
 *
 * 화면은 "무엇을 할지"를 담은 커맨드를 만들어 실행기(useCommandRunner)에 넘기기만 한다.
 * 실행, 성공 안내, 실패 문구 변환, 되돌리기는 실행기가 모든 화면에서 같은 방식으로 처리한다.
 *
 * - Client: 화면(CategoriesView, TransactionsView) — 커맨드를 만든다
 * - Command: 이 인터페이스와 categoryCommands / transactionCommands 의 구현
 * - Receiver: CategoryService, TransactionService — 실제 작업을 한다
 * - Invoker: useCommandRunner — 커맨드를 실행하고 결과를 안내하며, 마지막 커맨드를 되돌린다
 */
export interface Command {
  /** 서비스 규칙 위반이 아닌 실패(네트워크·권한 등)에 보여줄 문구 */
  readonly failureMessage: string

  /** 작업을 실행하고 성공 안내 문구를 돌려준다. 실패하면 예외를 던진다. */
  execute(): Promise<string>

  /**
   * 실행한 작업을 되돌리고 안내 문구를 돌려준다.
   * 되돌릴 수 없는 작업(생성·정산·취소)은 구현하지 않는다.
   */
  undo?(): Promise<string>
}
