package com.es2.composite;

public class Main {
    public static void main(String[] args) {

        // Criar links (Leaf)
        Link link1 = new Link();
        link1.setLabel("Home");
        link1.setURL("http://home.com");

        Link link2 = new Link();
        link2.setLabel("Contactos");
        link2.setURL("http://contactos.com");

        Link link3 = new Link();
        link3.setLabel("Sobre Nós");
        link3.setURL("http://sobrenos.com");

        Link link4 = new Link();
        link4.setLabel("Produtos");
        link4.setURL("http://produtos.com");

        // Criar submenu
        SubMenu subMenu = new SubMenu();
        subMenu.setLabel("Empresa");
        subMenu.addChild(link2);
        subMenu.addChild(link3);

        // Criar submenu principal
        SubMenu menuPrincipal = new SubMenu();
        menuPrincipal.setLabel("Menu Principal");
        menuPrincipal.addChild(link1);
        menuPrincipal.addChild(subMenu);  // submenu dentro de submenu
        menuPrincipal.addChild(link4);

        // Mostrar todas as opções
        menuPrincipal.showOptions();
    }
}
