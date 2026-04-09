package memento;

import java.util.ArrayDeque;
import java.util.Deque;

/**
 * M6 — Memento Pattern
 * Papel: CARETAKER
 *
 * Gere o histórico de estados do sistema de logs numa pilha (Deque).
 * Não inspeciona nem modifica o conteúdo dos Mementos — apenas os
 * armazena e devolve ao Originator quando solicitado.
 *
 * Permite:
 *   - push(originator) → guarda o estado atual
 *   - undo(originator) → restaura o estado anterior (desfaz a última alteração)
 *   - peek()           → consulta o estado mais recente sem restaurar
 */
public class LogSystemCaretaker {

    private final Deque<LogSystemState> history = new ArrayDeque<>();

    /**
     * Guarda o estado atual do Originator na pilha de histórico.
     */
    public void push(LogSystemOriginator originator) {
        LogSystemState state = originator.save();
        history.push(state);
        System.out.println("[Caretaker] Histórico: " + history.size() + " estado(s) guardado(s).");
    }

    /**
     * Restaura o estado mais recente guardado (undo).
     * Não faz nada se o histórico estiver vazio.
     */
    public void undo(LogSystemOriginator originator) {
        if (history.isEmpty()) {
            System.out.println("[Caretaker] Sem estados para restaurar.");
            return;
        }
        LogSystemState state = history.pop();
        originator.restore(state);
        System.out.println("[Caretaker] Undo efetuado. Histórico restante: " + history.size());
    }

    /**
     * Consulta o estado mais recente sem o remover da pilha.
     */
    public LogSystemState peek() {
        return history.isEmpty() ? null : history.peek();
    }

    public int historySize() {
        return history.size();
    }
}