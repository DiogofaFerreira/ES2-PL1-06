package com.es2.memento;

import java.util.ArrayList;

public class Server {
    private ArrayList<String> studentNames;

    public Server() {
        this.studentNames = new ArrayList<>();
    }

    public void addStudent(String studentName) throws ExistingStudentException {
        if (studentNames.contains(studentName)) {
            throw new ExistingStudentException("Student " + studentName + " already exists");
        }
        studentNames.add(studentName);
    }

    public ArrayList<String> getStudentNames() {
        return studentNames;
    }

    public Memento backup() {
        return new Memento(new ArrayList<>(studentNames));
    }

    public void restore(Memento state) {
        this.studentNames = new ArrayList<>(state.getState());
    }
}