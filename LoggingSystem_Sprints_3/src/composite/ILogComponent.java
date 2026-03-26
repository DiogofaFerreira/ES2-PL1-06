package composite;

/**
 * M4 — Composite Pattern
 * Componente base: tratamento uniforme de logs individuais e grupos.
 */
public interface ILogComponent {
    void log(String message);
}
