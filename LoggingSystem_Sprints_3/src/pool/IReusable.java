package pool;

/**
 * M5 — Object Pool Pattern
 * Interface obrigatória para todos os objetos geridos pelo pool.
 * O reset() limpa o estado antes do objeto ser devolvido ao pool.
 */
public interface IReusable {
    void reset();
}
