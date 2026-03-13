package com.es2.memento;

public class Main {
    public static void main(String[] args) throws Exception {
        Server s = new Server();
        BackupService backup = new BackupService(s);

        backup.takeSnapshot();          // snapshot 0 — lista vazia
        s.addStudent("Maria José");
        backup.takeSnapshot();          // snapshot 1 — [Maria José]
        s.addStudent("Manuel António");

        System.out.println(s.getStudentNames().size()); // esperado: 2

        backup.restoreSnapshot(1);
        System.out.println(s.getStudentNames().size()); // esperado: 1
    }
}