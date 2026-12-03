package com.warranty.system.exception;

import com.warranty.system.config.BusinessTime;
import com.warranty.system.dto.response.ApiErrorResponse;
import com.fasterxml.jackson.databind.JsonMappingException;
import com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
@lombok.extern.slf4j.Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiErrorResponse> handleUploadTooLarge(Exception ex) {
        return build(HttpStatus.PAYLOAD_TOO_LARGE, "PAYLOAD_TOO_LARGE", "Ảnh tối đa 5 MB, video tối đa 20 MB; tổng tệp tối đa 50 MB mỗi phiếu.", null);
    }

    @ExceptionHandler({org.springframework.web.multipart.MultipartException.class,
            org.springframework.web.multipart.support.MissingServletRequestPartException.class})
    public ResponseEntity<ApiErrorResponse> handleInvalidMultipart(Exception ex) {
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Dữ liệu tải lên không hợp lệ. Cần phần request và các tệp đính kèm hợp lệ.", null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError err : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.putIfAbsent(err.getField(), err.getDefaultMessage());
        }
        String firstMsg = fieldErrors.values().stream().findFirst().orElse("Dữ liệu đầu vào không hợp lệ");
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", firstMsg, fieldErrors);
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiErrorResponse> handleBusiness(BusinessException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getCode(), ex.getMessage(), ex.getFieldErrors());
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ApiErrorResponse> handleDuplicate(DuplicateResourceException ex) {
        return build(HttpStatus.CONFLICT, ex.getCode(), ex.getMessage(), ex.getFieldErrors());
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, "NOT_FOUND", ex.getMessage(), null);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiErrorResponse> handleBadCredentials(BadCredentialsException ex) {
        return build(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không chính xác", null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(AccessDeniedException ex) {
        String msg = (ex.getMessage() != null && !ex.getMessage().equalsIgnoreCase("Access Denied"))
                ? ex.getMessage()
                : "Bạn không có quyền thực hiện thao tác này";
        return build(HttpStatus.FORBIDDEN, "FORBIDDEN", msg, null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrity(DataIntegrityViolationException ex) {
        return build(HttpStatus.CONFLICT, "CONCURRENT_UPDATE", "Thao tác vi phạm ràng buộc dữ liệu (dữ liệu bị trùng hoặc đang được tham chiếu)", null);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleQueryValidation(ConstraintViolationException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        for (var violation : ex.getConstraintViolations()) {
            String path = violation.getPropertyPath().toString();
            fields.putIfAbsent(path.substring(path.lastIndexOf('.') + 1), violation.getMessage());
        }
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                fields.values().stream().findFirst().orElse("Tham số không hợp lệ."), fields);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorResponse> handleWrongType(MethodArgumentTypeMismatchException ex) {
        String message = "Giá trị tham số " + ex.getName() + " không hợp lệ.";
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, Map.of(ex.getName(), message));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleJson(HttpMessageNotReadableException ex) {
        if (ex.getCause() instanceof UnrecognizedPropertyException unknown) {
            String message = "Trường " + unknown.getPropertyName() + " không được phép.";
            return build(HttpStatus.BAD_REQUEST, "UNKNOWN_FIELD", message, Map.of(unknown.getPropertyName(), message));
        }
        String message = "Dữ liệu gửi lên sai định dạng hoặc chứa giá trị không hợp lệ.";
        if (ex.getCause() instanceof JsonMappingException mapping && !mapping.getPath().isEmpty()) {
            String field = mapping.getPath().get(mapping.getPath().size() - 1).getFieldName();
            if (field != null) return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, Map.of(field, message));
        }
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, Map.of());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidInput(IllegalArgumentException ex) {
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ.", Map.of());
    }

    @ExceptionHandler(org.springframework.dao.ConcurrencyFailureException.class)
    public ResponseEntity<ApiErrorResponse> handleConcurrency(Exception ex) {
        return build(HttpStatus.CONFLICT, "CONCURRENT_UPDATE", "Dữ liệu vừa được cập nhật. Vui lòng tải lại và thử lại.", null);
    }
    @ExceptionHandler(org.springframework.security.core.AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> handleAuthentication(Exception ex) {
        return build(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Không thể đăng nhập. Kiểm tra thông tin hoặc trạng thái tài khoản.", null);
    }
    @ExceptionHandler(org.springframework.web.HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> unsupportedMedia(Exception ex) {
        return build(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_MEDIA_TYPE", "Định dạng nội dung không được hỗ trợ.", null);
    }

    @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> unsupportedMethod(Exception ex) {
        return build(HttpStatus.METHOD_NOT_ALLOWED, "METHOD_NOT_ALLOWED", "Phương thức HTTP không được hỗ trợ.", null);
    }

    @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
    public ResponseEntity<ApiErrorResponse> missingResource(Exception ex) {
        return build(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy tài nguyên.", null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleGeneric(Exception ex) {
        log.error("Unexpected request processing failure", ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Không thể xử lý yêu cầu. Vui lòng thử lại sau.", null);
    }

    private ResponseEntity<ApiErrorResponse> build(HttpStatus status, String code, String message, Map<String, String> fieldErrors) {
        ApiErrorResponse body = ApiErrorResponse.builder()
                .timestamp(OffsetDateTime.now(BusinessTime.ZONE))
                .status(status.value())
                .error(code)
                .message(message)
                .fieldErrors(fieldErrors == null ? Map.of() : fieldErrors)
                .build();
        return ResponseEntity.status(status).body(body);
    }
}
