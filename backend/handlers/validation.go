package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/go-playground/validator/v10"
)

var validate = validator.New()

// validateRequest decodes and validates a request body
func validateRequest(r *http.Request, payload interface{}) error {
	if err := json.NewDecoder(r.Body).Decode(payload); err != nil {
		return err
	}
	return validate.Struct(payload)
}

// sendValidationError sends a 400 response with detailed validation errors
func sendValidationError(w http.ResponseWriter, err error) {
	errors := make(map[string]string)
	if vErrs, ok := err.(validator.ValidationErrors); ok {
		for _, e := range vErrs {
			errors[e.Field()] = e.Tag()
		}
	} else {
		errors["message"] = "Invalid request format"
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusBadRequest)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": false,
		"errors":  errors,
	})
}
