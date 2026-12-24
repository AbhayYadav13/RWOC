import React from "react";

const QuizList = ({
  quizzes,
  onSelectQuiz,
  onCreateQuiz,
  onDeleteQuiz,
  onViewResults,
}) => {
  return (
    <div className="fade-in">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "2rem",
        }}
      >
        <h2>Available Quizzes</h2>
        {onCreateQuiz && (
          <button onClick={onCreateQuiz} className="btn btn-primary">
            + Create New Quiz
          </button>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: "1.5rem",
        }}
      >
        {quizzes.length === 0 ? (
          <p
            style={{
              color: "var(--text-muted)",
              gridColumn: "1/-1",
              textAlign: "center",
            }}
          >
            No quizzes available at the moment.
          </p>
        ) : (
          quizzes.map((quiz) => (
            <div
              key={quiz._id}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                transition: "all 0.3s",
                cursor: onSelectQuiz ? "pointer" : "default",
              }}
            >
              <div
                style={{ flex: 1 }}
                onClick={() => onSelectQuiz && onSelectQuiz(quiz._id)}
              >
                <h3 style={{ marginTop: 0, color: "var(--primary)" }}>
                  {quiz.title}
                </h3>
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                  {quiz.description}
                </p>
                <div
                  style={{
                    marginTop: "1rem",
                    fontSize: "0.8rem",
                    color: "var(--text-muted)",
                  }}
                >
                  Questions: {quiz.questionCount || quiz.questions?.length || 0}
                </div>
              </div>

              {onDeleteQuiz && (
                <div
                  style={{
                    marginTop: "1.5rem",
                    borderTop: "1px solid var(--border)",
                    paddingTop: "1rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  {onViewResults && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewResults(quiz._id);
                      }}
                      className="btn"
                      style={{
                        color: "var(--primary)",
                        padding: "0.5rem",
                        background: "transparent",
                      }}
                    >
                      View Results
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (
                        window.confirm(
                          "Are you sure you want to delete this quiz?",
                        )
                      )
                        onDeleteQuiz(quiz._id);
                    }}
                    className="btn"
                    style={{
                      color: "var(--danger)",
                      padding: "0.5rem",
                      background: "transparent",
                    }}
                  >
                    Delete Quiz
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default QuizList;
