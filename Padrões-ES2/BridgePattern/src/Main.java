package com.es2.bridge;

public class Main {
    public static void main(String[] args) throws ServiceNotFoundException {

        // ===== Teste 1: Adicionar serviço e armazenar conteúdo =====
        System.out.println("=== Teste 1: Adicionar serviço e armazenar conteúdo ===");
        APIRequest apiRequest = new APIRequest();

        APIMoodle moodle = new APIMoodle();
        String serviceId = apiRequest.addService(moodle);
        System.out.println("Serviço adicionado com ID: " + serviceId);

        String contentId1 = apiRequest.setContent(serviceId, "Aula 1 - Introdução");
        String contentId2 = apiRequest.setContent(serviceId, "Aula 2 - Padrões");
        String contentId3 = apiRequest.setContent(serviceId, "Aula 3 - Bridge");
        System.out.println("Conteúdo 1 adicionado com ID: " + contentId1);
        System.out.println("Conteúdo 2 adicionado com ID: " + contentId2);
        System.out.println("Conteúdo 3 adicionado com ID: " + contentId3);

        // ===== Teste 2: Obter conteúdo específico =====
        System.out.println("\n=== Teste 2: Obter conteúdo específico ===");
        String result = apiRequest.getContent(serviceId, contentId1);
        System.out.println("Conteúdo com ID " + contentId1 + ": " + result);

        // ===== Teste 3: Obter conteúdo inexistente (deve retornar null) =====
        System.out.println("\n=== Teste 3: Conteúdo inexistente (esperado: null) ===");
        String nullResult = apiRequest.getContent(serviceId, "999");
        System.out.println("Conteúdo com ID 999: " + nullResult);

        // ===== Teste 4: ServiceNotFoundException =====
        System.out.println("\n=== Teste 4: ServiceNotFoundException ===");
        try {
            apiRequest.getContent("servicoInexistente", contentId1);
        } catch (ServiceNotFoundException e) {
            System.out.println("Exceção apanhada corretamente: " + e.getMessage());
        }

        // ===== Teste 5: APIRequestContentAggregator =====
        System.out.println("\n=== Teste 5: APIRequestContentAggregator (todo o conteúdo) ===");
        APIRequestContentAggregator aggregator = new APIRequestContentAggregator();

        APIMoodle moodle2 = new APIMoodle();
        String serviceId2 = aggregator.addService(moodle2);
        aggregator.setContent(serviceId2, "Conteúdo A");
        aggregator.setContent(serviceId2, "Conteúdo B");
        aggregator.setContent(serviceId2, "Conteúdo C");

        String aggregated = aggregator.getContent(serviceId2, "qualquer");
        System.out.println("Conteúdo agregado: " + aggregated);
    }
}