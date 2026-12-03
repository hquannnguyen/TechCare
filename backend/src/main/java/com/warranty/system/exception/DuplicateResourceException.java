package com.warranty.system.exception;

public class DuplicateResourceException extends BusinessException {
    public DuplicateResourceException(String code, String field, String message) {
        super(code, field, message);
    }
}
