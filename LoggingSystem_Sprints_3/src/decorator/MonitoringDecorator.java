package decorator;

import bridge.LogHandler;
import model.LogEntry;
import model.LogLevel;

/**
 * M7 — Decorator Pattern
 * Papel: DECORATOR CONCRETO — Integração com monitorização
 *
 * Regista métricas de cada log num sistema de monitorização externo
 * (ex.: Prometheus, Datadog, Grafana).
 * Conta o número total de logs processados por nível.
 *
 * Pode ser empilhado sobre qualquer LogHandler, inclusivamente
 * sobre outros Decorators:
 *   LogHandler h = new MonitoringDecorator(
 *                      new AlertDecorator(
 *                          new FileHandler("logs.txt"), "admin@empresa.pt"));
 */
public class MonitoringDecorator extends LogHandlerDecorator {

    private int debugCount   = 0;
    private int infoCount    = 0;
    private int warningCount = 0;
    private int errorCount   = 0;

    public MonitoringDecorator(LogHandler wrapped) {
        super(wrapped);
    }

    @Override
    public void handle(LogEntry entry) {
        // Regista métricas ANTES de delegar
        trackMetric(entry.getLevel());

        // Comportamento original
        super.handle(entry);
    }

    private void trackMetric(LogLevel level) {
        switch (level) {
            case DEBUG   -> debugCount++;
            case INFO    -> infoCount++;
            case WARNING -> warningCount++;
            case ERROR   -> errorCount++;
        }
        System.out.println("[MonitoringDecorator] Métrica registada → "
                + level + " | Total: " + getTotalCount());
    }

    // ── Relatório de métricas ────────────────────────────────────────

    public int getDebugCount()   { return debugCount; }
    public int getInfoCount()    { return infoCount; }
    public int getWarningCount() { return warningCount; }
    public int getErrorCount()   { return errorCount; }
    public int getTotalCount()   { return debugCount + infoCount + warningCount + errorCount; }

    public void printReport() {
        System.out.println("[MonitoringDecorator] ── Relatório de Métricas ──");
        System.out.println("  DEBUG:   " + debugCount);
        System.out.println("  INFO:    " + infoCount);
        System.out.println("  WARNING: " + warningCount);
        System.out.println("  ERROR:   " + errorCount);
        System.out.println("  TOTAL:   " + getTotalCount());
    }
}