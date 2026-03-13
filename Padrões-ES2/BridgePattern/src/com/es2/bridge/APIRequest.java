package com.es2.bridge;

import java.util.HashMap;

public class APIRequest {
    protected HashMap<String, APIServiceInterface> services = new HashMap<>();

    public APIRequest() {
    }

    public String addService(APIServiceInterface service) {
        String id = String.valueOf(services.size() + 1);
        services.put(id, service);
        return id;
    }

    public String setContent(String serviceId, String content) throws ServiceNotFoundException {
        APIServiceInterface service = services.get(serviceId);
        if (service == null) throw new ServiceNotFoundException("Service not found: " + serviceId);
        return service.setContent(content);
    }

    public String getContent(String serviceId, String contentId) throws ServiceNotFoundException {
        APIServiceInterface service = services.get(serviceId);
        if (service == null) throw new ServiceNotFoundException("Service not found: " + serviceId);
        return service.getContent(contentId);
    }
}