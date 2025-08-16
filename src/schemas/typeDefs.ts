export const typeDefs = `#graphql
  scalar DateTime

  type User {
    id: ID!
    name: String!
    email: String
    avatar: String
    createdAt: DateTime!
    updatedAt: DateTime!
    createdRooms: [Room!]!
    participations: [Participant!]!
  }

  type Room {
    id: ID!
    code: String!
    name: String!
    description: String
    maxPlayers: Int!
    status: RoomStatus!
    createdAt: DateTime!
    updatedAt: DateTime!
    creator: User!
    participants: [Participant!]!
    questions: [Question!]!
    gameSession: GameSession
  }

  type Question {
    id: ID!
    title: String!
    content: String!
    type: QuestionType!
    timeLimit: Int!
    points: Int!
    order: Int!
    createdAt: DateTime!
    updatedAt: DateTime!
    room: Room!
    options: [Option!]!
  }

  type Option {
    id: ID!
    content: String!
    isCorrect: Boolean!
    order: Int!
    createdAt: DateTime!
    question: Question!
  }

  type Participant {
    id: ID!
    nickname: String!
    score: Int!
    status: ParticipantStatus!
    joinedAt: DateTime!
    user: User!
    room: Room!
  }

  type GameSession {
    id: ID!
    status: GameStatus!
    currentQuestion: Int
    startedAt: DateTime
    endedAt: DateTime
    createdAt: DateTime!
    room: Room!
  }

  type Answer {
    id: ID!
    timeSpent: Int!
    points: Int!
    answeredAt: DateTime!
    user: User!
    question: Question!
    option: Option!
  }

  enum RoomStatus {
    WAITING
    PLAYING
    FINISHED
  }

  enum QuestionType {
    MULTIPLE_CHOICE
    TRUE_FALSE
  }

  enum ParticipantStatus {
    JOINED
    READY
    PLAYING
    FINISHED
  }

  enum GameStatus {
    NOT_STARTED
    IN_PROGRESS
    PAUSED
    FINISHED
  }

  input CreateUserInput {
    name: String!
    email: String
    avatar: String
  }

  input CreateGuestUserInput {
    name: String!
  }

  input RegisterInput {
    name: String!
    email: String!
    password: String
  }

  input LoginInput {
    email: String!
    password: String
  }

  input UpdateProfileInput {
    name: String
    avatar: String
  }

  input CreateRoomInput {
    name: String!
    description: String
    maxPlayers: Int
  }

  input CreateQuestionInput {
    title: String!
    content: String!
    type: QuestionType
    timeLimit: Int
    points: Int
    options: [CreateOptionInput!]!
  }

  input CreateOptionInput {
    content: String!
    isCorrect: Boolean!
    order: Int!
  }

  input JoinRoomInput {
    roomCode: String!
    nickname: String!
  }

  input SubmitAnswerInput {
    questionId: ID!
    optionId: ID!
    timeSpent: Int!
  }

  type JoinRoomResponse {
    success: Boolean!
    message: String!
    participant: Participant
  }

  type AuthResponse {
    success: Boolean!
    message: String!
    user: User
    token: String
  }

  type Query {
    hello: String
    me: User
    room(id: ID!): Room
    roomByCode(code: String!): Room
    myRooms: [Room!]!
    question(id: ID!): Question
    leaderboard(roomId: ID!): [Participant!]!
  }

  type Mutation {
    createUser(input: CreateUserInput!): User!
    createGuestUser(input: CreateGuestUserInput!): AuthResponse!
    register(input: RegisterInput!): AuthResponse!
    login(input: LoginInput!): AuthResponse!
    updateProfile(input: UpdateProfileInput!): User!
    createRoom(input: CreateRoomInput!): Room!
    addQuestion(roomId: ID!, input: CreateQuestionInput!): Question!
    joinRoom(input: JoinRoomInput!): JoinRoomResponse!
    leaveRoom(roomId: ID!): Boolean!
    startGame(roomId: ID!): GameSession!
    nextQuestion(roomId: ID!): Boolean!
    submitAnswer(input: SubmitAnswerInput!): Answer!
    endGame(roomId: ID!): Boolean!
  }

  type Subscription {
    roomUpdated(roomId: ID!): Room!
    gameUpdated(roomId: ID!): GameSession!
    participantJoined(roomId: ID!): Participant!
    participantLeft(roomId: ID!): String!
    questionStarted(roomId: ID!): Question!
    questionTimeout(roomId: ID!): QuestionTimeoutPayload!
    questionResults(roomId: ID!): QuestionResultsPayload!
    answerSubmitted(roomId: ID!): Answer!
    answerReceived(roomId: ID!): AnswerReceivedPayload!
    leaderboardUpdated(roomId: ID!): [Participant!]!
    gameStarted(roomId: ID!): GameStartedPayload!
    gameEnded(roomId: ID!): GameEndedPayload!
  }

  type QuestionTimeoutPayload {
    questionId: ID!
    message: String!
  }

  type QuestionResultsPayload {
    questionId: ID!
    results: [Answer!]!
    correctOption: Option!
  }

  type AnswerReceivedPayload {
    userId: ID!
    answered: Boolean!
  }

  type GameStartedPayload {
    gameSession: GameSession!
    firstQuestion: Question!
  }

  type GameEndedPayload {
    gameSession: GameSession!
    finalLeaderboard: [Participant!]!
    message: String!
  }
`;