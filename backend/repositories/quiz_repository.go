package repositories

import (
	"context"

	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// QuizRepository defines the interface for quiz data access
type QuizRepository interface {
	Create(ctx context.Context, quiz *models.Quiz) error
	FindByID(ctx context.Context, id primitive.ObjectID) (*models.Quiz, error)
	FindByEvent(ctx context.Context, eventID primitive.ObjectID, filters QuizFilters) ([]models.Quiz, error)
	FindByCode(ctx context.Context, code string) (*models.Quiz, error)
	Update(ctx context.Context, id primitive.ObjectID, update bson.M) error
	Delete(ctx context.Context, id primitive.ObjectID) error
}

// QuizFilters contains optional filters for quiz queries
type QuizFilters struct {
	Mode   string // "static", "live", or empty for all
	Status string // quiz status filter, or empty for all
}

type mongoQuizRepo struct {
	collection *mongo.Collection
}

// NewQuizRepository creates a new MongoDB-backed quiz repository
func NewQuizRepository() QuizRepository {
	return &mongoQuizRepo{
		collection: config.GetCollection(models.GetQuizCollectionName()),
	}
}

func (r *mongoQuizRepo) Create(ctx context.Context, quiz *models.Quiz) error {
	_, err := r.collection.InsertOne(ctx, quiz)
	return err
}

func (r *mongoQuizRepo) FindByID(ctx context.Context, id primitive.ObjectID) (*models.Quiz, error) {
	var quiz models.Quiz
	err := r.collection.FindOne(ctx, bson.M{"_id": id}).Decode(&quiz)
	if err != nil {
		return nil, err
	}
	return &quiz, nil
}

func (r *mongoQuizRepo) FindByEvent(ctx context.Context, eventID primitive.ObjectID, filters QuizFilters) ([]models.Quiz, error) {
	filter := bson.M{"eventId": eventID}

	// Apply optional mode filter
	if filters.Mode != "" {
		filter["mode"] = filters.Mode
	}

	// Apply optional status filter
	if filters.Status != "" {
		filter["status"] = filters.Status
	}

	opts := options.Find().SetSort(bson.D{{Key: "createdAt", Value: -1}})
	cursor, err := r.collection.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var quizzes []models.Quiz
	if err := cursor.All(ctx, &quizzes); err != nil {
		return nil, err
	}
	return quizzes, nil
}

func (r *mongoQuizRepo) FindByCode(ctx context.Context, code string) (*models.Quiz, error) {
	var quiz models.Quiz
	err := r.collection.FindOne(ctx, bson.M{"sessionCode": code}).Decode(&quiz)
	if err != nil {
		return nil, err
	}
	return &quiz, nil
}

func (r *mongoQuizRepo) Update(ctx context.Context, id primitive.ObjectID, update bson.M) error {
	_, err := r.collection.UpdateOne(ctx, bson.M{"_id": id}, update)
	return err
}

func (r *mongoQuizRepo) Delete(ctx context.Context, id primitive.ObjectID) error {
	_, err := r.collection.DeleteOne(ctx, bson.M{"_id": id})
	return err
}
