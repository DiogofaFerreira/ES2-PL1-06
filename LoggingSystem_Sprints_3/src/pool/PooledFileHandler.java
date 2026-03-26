package pool;

import config.LogConfig;
import model.LogEntry;

import java.io.FileWriter;
import java.io.IOException;

/**
 * M5 — Substituto do FileHandler que implementa IReusable.
 * Em vez de abrir um FileWriter novo a cada handle(), este objeto
 * é gerido pelo ObjectPool e reutilizado entre chamadas.
 *
 * Resolve o problema identificado no FileHandler original:
 * "new FileWriter(...)" era criado a cada invocação de handle().
 */
public class PooledFileHandler implements IReusable {

    private String filename;
    private FileWriter fileWriter;

    public PooledFileHandler(String filename) {
        this.filename = filename;
        openWriter();
    }

    private void openWriter() {
        try {
            // append=true para não apagar logs anteriores
            this.fileWriter = new FileWriter(filename, true);
            System.out.println("[PooledFileHandler] FileWriter aberto para: " + filename);
        } catch (IOException e) {
            System.out.println("[PooledFileHandler] Erro ao abrir ficheiro: " + e.getMessage());
        }
    }

    public void handle(LogEntry entry) {
        LogConfig config = LogConfig.getInstance();
        String output = String.format(
                config.getFormat(),
                entry.getLevel(),
                entry.getTimestamp(),
                entry.getMessage()
        );
        try {
            fileWriter.write(output + "\n");
            fileWriter.flush();
            System.out.println("[PooledFileHandler] Escrito em " + filename + ": " + output);
        } catch (IOException e) {
            System.out.println("[PooledFileHandler] Erro ao escrever: " + e.getMessage());
        }
    }

    /**
     * Chamado pelo ObjectPool quando o objeto é devolvido.
     * Não fecha o FileWriter — mantém-no aberto para reutilização.
     * Apenas limpa o estado interno se necessário.
     */
    @Override
    public void reset() {
        // FileWriter mantém-se aberto; apenas re-lemos a config
        this.filename = LogConfig.getInstance().getDestination().equals("console")
                ? this.filename
                : LogConfig.getInstance().getDestination();
        System.out.println("[PooledFileHandler] reset() — pronto para reutilização.");
    }

    public void close() {
        try {
            if (fileWriter != null) fileWriter.close();
        } catch (IOException e) {
            System.out.println("[PooledFileHandler] Erro ao fechar: " + e.getMessage());
        }
    }
}
