package composite;

import java.util.ArrayList;
import java.util.List;

/**
 * M4 — Composto do Composite.
 * Agrupa ILogComponent (SingleLog ou outros LogGroup).
 * Um log() propaga-se recursivamente a todos os filhos.
 *
 * Exemplos de grupos: "autenticação", "base-de-dados", "rede", "interface"
 */
public class LogGroup implements ILogComponent {

    private final String name;
    private final List<ILogComponent> children = new ArrayList<>();

    public LogGroup(String name) {
        this.name = name;
    }

    public void add(ILogComponent component) {
        children.add(component);
    }

    public void remove(ILogComponent component) {
        children.remove(component);
    }

    public List<ILogComponent> getChildren() {
        return children;
    }

    public String getName() {
        return name;
    }

    /**
     * Propaga o log a todos os filhos — sejam SingleLog ou LogGroup aninhados.
     */
    @Override
    public void log(String message) {
        System.out.println("[LogGroup: " + name + "] a propagar mensagem...");
        for (ILogComponent child : children) {
            child.log(message);
        }
    }

    /**
     * Filtragem por categoria: propaga apenas aos SingleLog cuja categoria
     * corresponde ao valor pedido. Em subgrupos, a filtragem é recursiva.
     *
     * Exemplo: sistemaGroup.log("msg", "auth")
     * → só os SingleLog com category="auth" recebem o log
     */
    public void log(String message, String categoria) {
        for (ILogComponent child : children) {
            if (child instanceof SingleLog sl && sl.getCategory().equals(categoria)) {
                sl.log(message);
            } else if (child instanceof LogGroup lg) {
                lg.log(message, categoria); // recursivo nos subgrupos
            }
        }
    }

    /**
     * Devolve um filho (SingleLog ou LogGroup) pelo nome/categoria.
     * Útil para filtrar e analisar um componente específico da aplicação.
     *
     * Exemplo: sistemaGroup.getChild("autenticação")
     */
    public ILogComponent getChild(String name) {
        for (ILogComponent child : children) {
            if (child instanceof LogGroup lg && lg.getName().equals(name)) {
                return lg;
            }
            if (child instanceof SingleLog sl && sl.getCategory().equals(name)) {
                return sl;
            }
        }
        return null;
    }
}
