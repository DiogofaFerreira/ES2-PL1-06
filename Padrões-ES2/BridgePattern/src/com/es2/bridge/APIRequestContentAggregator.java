package com.es2.bridge;

public class APIRequestContentAggregator extends APIRequest {

    public APIRequestContentAggregator() {
        super();
    }

    @Override
    public String getContent(String serviceId, String contentId) throws ServiceNotFoundException {
        APIServiceInterface service = services.get(serviceId);
        if (service == null) throw new ServiceNotFoundException("Service not found: " + serviceId);
        // Retorna todo o conteúdo agregado passando "0"
        return service.getContent("0");
    }
}