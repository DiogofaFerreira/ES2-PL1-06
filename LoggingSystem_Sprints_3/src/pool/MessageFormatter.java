package pool;

import config.LogConfig;
import model.LogEntry;

/**
 * M5 — Object Pool Pattern
 * Formatador de mensagens reutilizável.
 *
 * Em vez de repetir String.format(...) em cada Handler (ConsoleHandler,
 * FileHandler, DatabaseHandler), este objeto é gerido pelo ObjectPool
 * e reutilizado entre chamadas, evitando criação repetida.
 *
 * O reset() atualiza o formato a partir do LogConfig caso tenha mudado,
 * garantindo que o objeto devolvido ao pool está sempre em estado limpo.
 */
public class MessageFormatter implements IReusable {

    private String format;

    public MessageFormatter() {
        this.format = LogConfig.getInstance().getFormat();
    }

    /**
     * Formata uma LogEntry usando o formato definido no LogConfig.
     * Substitui os três marcadores: nível, timestamp e mensagem.
     */
    public String format(LogEntry entry) {
        return String.format(
                format,
                entry.getLevel(),
                entry.getTimestamp(),
                entry.getMessage()
        );
    }

    /**
     * Chamado pelo ObjectPool quando o objeto é devolvido.
     * Atualiza o formato caso o LogConfig tenha sido alterado entretanto.
     */
    @Override
    public void reset() {
        this.format = LogConfig.getInstance().getFormat();
        System.out.println("[MessageFormatter] reset() — formato atualizado: " + format);
    }
}
