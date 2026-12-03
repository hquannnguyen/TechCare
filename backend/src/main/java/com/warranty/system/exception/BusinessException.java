package com.warranty.system.exception;

import java.util.Map;

public class BusinessException extends RuntimeException {
    private final String code;
    private final String field;

    public BusinessException(String code, String field, String message) {
        super(message);
        this.code = code;
        this.field = field;
    }

    public String getCode() {
        return code;
    }

    public Map<String, String> getFieldErrors() {
        return field == null ? Map.of() : Map.of(field, getMessage());
    }
}
