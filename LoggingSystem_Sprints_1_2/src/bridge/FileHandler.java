package bridge;

import config.LogConfig;
import model.LogEntry;
import java.io.FileWriter;
import java.io.IOException;

public class FileHandler implements LogHandler {
    private final String filename;

    public FileHandler(String filename) {
        this.filename = filename;
    }

    @Override
    public void handle(LogEntry entry) {
        LogConfig config = LogConfig.getInstance();
        String output = String.format(
                config.getFormat(),
                entry.getLevel(),
                entry.getTimestamp(),
                entry.getMessage()
        );
        try (FileWriter fw = new FileWriter(filename, true)) {
            fw.write(output + "\n");
            System.out.println("[FileHandler] Escrito em " + filename + ": " + output);
        } catch (IOException e) {
            System.out.println("[FileHandler] Erro ao escrever: " + e.getMessage());
        }
    }
}
