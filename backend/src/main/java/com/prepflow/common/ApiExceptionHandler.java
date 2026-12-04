package com.prepflow.common;
import com.prepflow.ai.AiServiceException;
import com.prepflow.auth.AuthController.UnauthorizedException;
import com.prepflow.auth.GoogleAuthenticationException;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.dao.DataIntegrityViolationException;
@RestControllerAdvice public class ApiExceptionHandler {
 private static final Logger log=LoggerFactory.getLogger(ApiExceptionHandler.class);
 @ExceptionHandler(UnauthorizedException.class) ResponseEntity<ApiError> unauthorized(UnauthorizedException e,HttpServletRequest r){return response(HttpStatus.UNAUTHORIZED,e.getMessage(),r);}
 @ExceptionHandler(GoogleAuthenticationException.class) ResponseEntity<ApiError> googleAuthentication(GoogleAuthenticationException e,HttpServletRequest r){return response(e.getStatus(),e.getMessage(),r);}
 @ExceptionHandler(ResourceNotFoundException.class) ResponseEntity<ApiError> notFound(ResourceNotFoundException e,HttpServletRequest r){return response(HttpStatus.NOT_FOUND,e.getMessage(),r);}
 @ExceptionHandler(ResourceConflictException.class) ResponseEntity<ApiError> resourceConflict(ResourceConflictException e,HttpServletRequest r){return response(HttpStatus.CONFLICT,e.getMessage(),r);}
 @ExceptionHandler(DataIntegrityViolationException.class) ResponseEntity<ApiError> conflict(DataIntegrityViolationException e,HttpServletRequest r){return response(HttpStatus.CONFLICT,"A record with one of these unique values already exists.",r);}
 @ExceptionHandler({IllegalArgumentException.class}) ResponseEntity<ApiError> badRequest(RuntimeException e,HttpServletRequest r){return response(HttpStatus.BAD_REQUEST,e.getMessage(),r);}
 @ExceptionHandler(AiServiceException.class) ResponseEntity<ApiError> aiUnavailable(AiServiceException e,HttpServletRequest r){return response(HttpStatus.valueOf(e.getStatusCode()),e.getMessage(),r);}
 @ExceptionHandler(MaxUploadSizeExceededException.class) ResponseEntity<ApiError> fileTooLarge(MaxUploadSizeExceededException e,HttpServletRequest r){return response(HttpStatus.PAYLOAD_TOO_LARGE,"Uploaded files must be 10 MB or smaller.",r);}
 @ExceptionHandler(MethodArgumentTypeMismatchException.class) ResponseEntity<ApiError> invalidIdentifier(MethodArgumentTypeMismatchException e,HttpServletRequest r){return response(HttpStatus.BAD_REQUEST,"The requested identifier is invalid.",r);}
 @ExceptionHandler(MethodArgumentNotValidException.class) ResponseEntity<ApiError> validation(MethodArgumentNotValidException e,HttpServletRequest r){String m=e.getBindingResult().getFieldErrors().stream().findFirst().map(x->x.getField()+": "+x.getDefaultMessage()).orElse("Invalid request.");if("/api/ai/chat".equals(r.getRequestURI()))log.warn("AI Assistant request rejected before controller: HTTP 400 validation.");return response(HttpStatus.BAD_REQUEST,m,r);}
 private ResponseEntity<ApiError> response(HttpStatus s,String m,HttpServletRequest r){return ResponseEntity.status(s).body(new ApiError(Instant.now(),s.value(),m,r.getRequestURI()));}
 public record ApiError(Instant timestamp,int status,String message,String path){}
}
