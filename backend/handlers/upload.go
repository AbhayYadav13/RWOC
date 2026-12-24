package handlers

import (
	"context"
	"net/http"
	"time"

	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/cloudinary/cloudinary-go/v2/api/uploader"
	"github.com/vknow360/Rwoc_Backend/config"
)

func UploadImage(w http.ResponseWriter, r *http.Request) {
	r.ParseMultipartForm(10 << 20) // 10MB max

	file, _, err := r.FormFile("image")
	if err != nil {
		respondJSON(w, 400, map[string]string{"message": "No file uploaded"})
		return
	}
	defer file.Close()

	cld, err := cloudinary.NewFromParams(
		config.AppConfig.CloudinaryName,
		config.AppConfig.CloudinaryKey,
		config.AppConfig.CloudinarySecret,
	)
	if err != nil {
		respondJSON(w, 500, map[string]string{"message": err.Error()})
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	result, err := cld.Upload.Upload(ctx, file, uploader.UploadParams{
		Folder: "rwoc-quiz",
	})
	if err != nil {
		respondJSON(w, 500, map[string]string{"message": err.Error()})
		return
	}

	respondJSON(w, 200, map[string]string{"url": result.SecureURL})
}
