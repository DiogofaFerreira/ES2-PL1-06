package memento;

import model.LogLevel;

/**
 * M6 — Memento Pattern
 * Papel: MEMENTO
 *
 * Armazena uma fotografia imutável do estado do sistema de logs:
 * - nível mínimo ativo
 * - destino dos registos
 * - formato das mensagens
 *
 * O estado interno é opaco ao exterior — só o LogSystemCaretaker
 * guarda/restaura este objeto; nunca acede diretamente aos campos.
 */

public class LogSystemState {

    private final LogLevel minLevel;
    private final String destination;
    private final String format;

    // Construtor com acesso de pacote — só o Originator cria Mementos
    LogSystemState(LogLevel minLevel, String destination, String format) {
        this.minLevel    = minLevel;
        this.destination = destination;
        this.format      = format;
    }

    // Getters com acesso de pacote — só o Originator lê o estado guardado
    LogLevel getMinLevel()    { return minLevel; }
    String   getDestination() { return destination; }
    String   getFormat()      { return format; }

    @Override
    public String toString() {
        return "LogSystemState{minLevel=" + minLevel
                + ", destination='" + destination + '\''
                + ", format='" + format + "'}";
    }
}
