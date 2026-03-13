package com.es2.bridge;

import java.util.LinkedHashMap;

public class APIMoodle implements APIServiceInterface {
    protected LinkedHashMap<String, String> content = new LinkedHashMap<>();

    @Override
    public String setContent(String content) {
        String id = String.valueOf(this.content.size() + 1);
        this.content.put(id, content);
        return id;
    }

    @Override
    public String getContent(String contentId) {
        // Se contentId == "0", retorna todo o conteúdo concatenado
        if (contentId.equals("0")) {
            StringBuilder sb = new StringBuilder();
            for (String val : content.values()) {
                sb.append(val);
            }
            return sb.length() > 0 ? sb.toString() : null;
        }
        return content.getOrDefault(contentId, null);
    }
}