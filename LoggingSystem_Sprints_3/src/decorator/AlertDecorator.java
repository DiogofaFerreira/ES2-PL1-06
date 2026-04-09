package decorator;

import bridge.LogHandler;
import model.LogEntry;
import model.LogLevel;

/**
 * M7 — Decorator Pattern
 * Papel: DECORATOR CONCRETO — Alertas automáticos
 *
 * Adiciona envio automático de alertas ao administrador sempre que
 * um log de nível ERROR (ou superior) é processado.
 *
 * Pode ser empilhado sobre qualquer LogHandler:
 *   LogHandler h = new AlertDecorator(new ConsoleHandler(), "admin@empresa.pt");
 *
 * O handler original continua a funcionar normalmente — este decorator
 * apenas acrescenta o comportamento de alerta sem o modificar.
 */
public class AlertDecorator extends LogHandlerDecorator {

    private final String adminEmail;

    public AlertDecorator(LogHandler wrapped, String adminEmail) {
        super(wrapped);
        this.adminEmail = adminEmail;
    }

    @Override
    public void handle(LogEntry entry) {
        // Comportamento original primeiro
        super.handle(entry);

        // Extensão: alerta automático para erros críticos
        if (entry.getLevel().isEnabledFor(LogLevel.ERROR)) {
            sendAlert(entry);
        }
    }

    private void sendAlert(LogEntry entry) {
        System.out.println("[AlertDecorator] ⚠ ALERTA enviado para " + adminEmail
                + " → [" + entry.getLevel() + "] " + entry.getMessage());
    }
}