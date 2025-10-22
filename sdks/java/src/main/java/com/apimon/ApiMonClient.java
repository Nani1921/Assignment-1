package com.apimon;

import okhttp3.*;
import java.io.IOException;

public class ApiMonClient {
    private final String baseUrl;
    private final String apiKey;
    private final String service;
    private final OkHttpClient http;

    public ApiMonClient(String apiKey, String service) {
        this(apiKey, service, "http://localhost:4000");
    }

    public ApiMonClient(String apiKey, String service, String baseUrl) {
        this.baseUrl = baseUrl;
        this.apiKey = apiKey;
        this.service = service;
        this.http = new OkHttpClient();
    }

    public void send(String endpoint, String method, long latencyMs, int statusCode, boolean success, String errorMessage) {
        String json = String.format("{\"apiKey\":\"%s\",\"service\":\"%s\",\"endpoint\":\"%s\",\"method\":\"%s\",\"timestamp\":%d,\"latencyMs\":%d,\"statusCode\":%d,\"success\":%s,\"errorMessage\":%s}",
                escape(apiKey), escape(service), escape(endpoint), escape(method), System.currentTimeMillis(), latencyMs, statusCode, success ? "true" : "false", errorMessage == null ? "null" : ("\"" + escape(errorMessage) + "\""));
        RequestBody body = RequestBody.create(json, MediaType.parse("application/json"));
        Request request = new Request.Builder().url(baseUrl + "/api/ingest").post(body).build();
        try (Response ignored = http.newCall(request).execute()) {
        } catch (IOException ignored) {
        }
    }

    private String escape(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
