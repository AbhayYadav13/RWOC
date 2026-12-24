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

// EventRepository defines the interface for event data access
type EventRepository interface {
	Create(ctx context.Context, event *models.Event) error
	FindByID(ctx context.Context, id primitive.ObjectID) (*models.Event, error)
	FindBySlug(ctx context.Context, slug string) (*models.Event, error)
	FindAll(ctx context.Context) ([]models.Event, error)
	FindPublished(ctx context.Context) ([]models.Event, error)
	Update(ctx context.Context, id primitive.ObjectID, update bson.M) error
	Delete(ctx context.Context, id primitive.ObjectID) error
}

type mongoEventRepo struct {
	collection *mongo.Collection
}

// NewEventRepository creates a new MongoDB-backed event repository
func NewEventRepository() EventRepository {
	return &mongoEventRepo{
		collection: config.GetCollection(models.GetEventCollectionName()),
	}
}

func (r *mongoEventRepo) Create(ctx context.Context, event *models.Event) error {
	_, err := r.collection.InsertOne(ctx, event)
	return err
}

func (r *mongoEventRepo) FindByID(ctx context.Context, id primitive.ObjectID) (*models.Event, error) {
	var event models.Event
	err := r.collection.FindOne(ctx, bson.M{"_id": id}).Decode(&event)
	if err != nil {
		return nil, err
	}
	return &event, nil
}

func (r *mongoEventRepo) FindBySlug(ctx context.Context, slug string) (*models.Event, error) {
	var event models.Event
	err := r.collection.FindOne(ctx, bson.M{"slug": slug}).Decode(&event)
	if err != nil {
		return nil, err
	}
	return &event, nil
}

func (r *mongoEventRepo) FindAll(ctx context.Context) ([]models.Event, error) {
	opts := options.Find().SetSort(bson.D{{Key: "createdAt", Value: -1}})
	cursor, err := r.collection.Find(ctx, bson.M{}, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var events []models.Event
	if err := cursor.All(ctx, &events); err != nil {
		return nil, err
	}
	return events, nil
}

func (r *mongoEventRepo) FindPublished(ctx context.Context) ([]models.Event, error) {
	filter := bson.M{
		"status": bson.M{"$in": []models.EventStatus{
			models.EventStatusPublished,
			models.EventStatusRegistration,
			models.EventStatusOngoing,
			models.EventStatusCompleted,
		}},
	}
	opts := options.Find().SetSort(bson.D{{Key: "eventStart", Value: -1}})

	cursor, err := r.collection.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var events []models.Event
	if err := cursor.All(ctx, &events); err != nil {
		return nil, err
	}
	return events, nil
}

func (r *mongoEventRepo) Update(ctx context.Context, id primitive.ObjectID, update bson.M) error {
	_, err := r.collection.UpdateOne(ctx, bson.M{"_id": id}, update)
	return err
}

func (r *mongoEventRepo) Delete(ctx context.Context, id primitive.ObjectID) error {
	_, err := r.collection.DeleteOne(ctx, bson.M{"_id": id})
	return err
}
