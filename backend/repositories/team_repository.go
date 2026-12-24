package repositories

import (
	"context"

	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

type TeamRepository interface {
	Create(ctx context.Context, team *models.Team) error
	FindByID(ctx context.Context, id primitive.ObjectID) (*models.Team, error)
	FindByEvent(ctx context.Context, eventID primitive.ObjectID) ([]models.Team, error)
	Update(ctx context.Context, id primitive.ObjectID, update bson.M) error
	Delete(ctx context.Context, id primitive.ObjectID) error
}

type mongoTeamRepo struct {
	collection *mongo.Collection
}

func NewTeamRepository() TeamRepository {
	return &mongoTeamRepo{
		collection: config.GetCollection("teams"),
	}
}

func (r *mongoTeamRepo) Create(ctx context.Context, team *models.Team) error {
	_, err := r.collection.InsertOne(ctx, team)
	return err
}

func (r *mongoTeamRepo) FindByID(ctx context.Context, id primitive.ObjectID) (*models.Team, error) {
	var team models.Team
	err := r.collection.FindOne(ctx, bson.M{"_id": id}).Decode(&team)
	return &team, err
}

func (r *mongoTeamRepo) FindByEvent(ctx context.Context, eventID primitive.ObjectID) ([]models.Team, error) {
	cursor, err := r.collection.Find(ctx, bson.M{"eventId": eventID})
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var teams []models.Team
	err = cursor.All(ctx, &teams)
	return teams, err
}

func (r *mongoTeamRepo) Update(ctx context.Context, id primitive.ObjectID, update bson.M) error {
	_, err := r.collection.UpdateOne(ctx, bson.M{"_id": id}, bson.M{"$set": update})
	return err
}

func (r *mongoTeamRepo) Delete(ctx context.Context, id primitive.ObjectID) error {
	_, err := r.collection.DeleteOne(ctx, bson.M{"_id": id})
	return err
}
