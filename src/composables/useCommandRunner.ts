import { computed, ref, shallowRef } from 'vue'
import type { Command } from '@/commands/Command'
import { toUserMessage } from '@/domain/RuleError'

export const UNDO_FAILURE_MESSAGE = '되돌리지 못했습니다. 다시 시도해주세요.'

export interface CommandNotice {
  kind: 'success' | 'error'
  text: string
}

/**
 * 커맨드 실행기(Command 패턴의 Invoker).
 *
 * - run(command): 실행하고 성공 안내를 남긴다. 실패하면 화면에 보여줄 문구를 돌려준다
 *   (실패 문구는 입력 근처에 표시해야 하므로 호출한 컴포넌트가 표시한다).
 * - undo(): 마지막으로 성공한 커맨드가 되돌릴 수 있는 것이면 되돌린다. 한 번만 가능하다.
 *
 * 새 작업이 실행되면 이전 커맨드는 더 이상 되돌릴 수 없다. 화면에 보이는 안내와
 * 되돌리기 버튼이 항상 같은 작업을 가리키게 하기 위해서다.
 */
export function useCommandRunner() {
  const notice = ref<CommandNotice | null>(null)
  // 커맨드 객체를 반응형으로 감싸지 않도록 shallowRef 를 쓴다
  const lastUndoable = shallowRef<Command | null>(null)
  const busy = ref(false)

  const canUndo = computed(() => lastUndoable.value !== null && !busy.value)

  /** 성공하면 null, 실패하면 사용자에게 보여줄 문구를 돌려준다. */
  async function run(command: Command): Promise<string | null> {
    notice.value = null
    lastUndoable.value = null
    busy.value = true
    try {
      const text = await command.execute()
      notice.value = { kind: 'success', text }
      lastUndoable.value = command.undo ? command : null
      return null
    } catch (error) {
      return toUserMessage(error, command.failureMessage)
    } finally {
      busy.value = false
    }
  }

  async function undo(): Promise<void> {
    const command = lastUndoable.value
    if (!command?.undo || busy.value) return
    lastUndoable.value = null
    busy.value = true
    try {
      notice.value = { kind: 'success', text: await command.undo() }
    } catch (error) {
      notice.value = { kind: 'error', text: toUserMessage(error, UNDO_FAILURE_MESSAGE) }
    } finally {
      busy.value = false
    }
  }

  return { notice, canUndo, run, undo }
}
