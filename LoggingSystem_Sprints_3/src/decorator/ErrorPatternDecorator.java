package decorator;

import bridge.LogHandler;
import model.LogEntry;
import model.LogLevel;

import java.util.ArrayList;
import java.util.List;

/**
 * M7 — Decorator Pattern
 * Papel: DECORATOR CONCRETO — Análise de padrões de erro
 *
 * Analisa automaticamente os logs de erro em busca de padrões repetidos.
 * Se a mesma mensagem de erro ocorrer mais do que um limiar definido,
 * emite um aviso de padrão detetado.
 *
 * Útil para detetar falhas recorrentes sem alterar nenhum handler existente.
 */
public class ErrorPatternDecorator extends LogHandlerDecorator {

    private final List<String> errorHistory = new ArrayList<>();
    private final int threshold;

    /**
     * @param wrapped   Handler original a decorar
     * @param threshold Número de erros iguais a partir do qual se emite alerta
     */
    public ErrorPatternDecorator(LogHandler wrapped, int threshold) {
        super(wrapped);
        this.threshold = threshold;
    }

    @Override
    public void handle(LogEntry entry) {
        // Comportamento original
        super.handle(entry);

        // Extensão: análise de padrões apenas para ERROR
        if (entry.getLevel() == LogLevel.ERROR) {
            analyzePattern(entry.getMessage());
        }
    }

    private void analyzePattern(String message) {
        errorHistory.add(message);

        long occurrences = errorHistory.stream()
                .filter(m -> m.equals(message))
                .count();

        System.out.println("[ErrorPatternDecorator] Erro registado (" + occurrences + "x): " + message);

        if (occurrences >= threshold) {
            System.out.println("[ErrorPatternDecorator] ⚠ PADRÃO DETETADO: \""
                    + message + "\" ocorreu " + occurrences + " vezes! Investigar.");
        }
    }

    public List<String> getErrorHistory() {
        return List.copyOf(errorHistory);
    }
}