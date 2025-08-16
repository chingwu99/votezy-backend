import { User, Room, Question, Option, Participant, GameSession, Answer } from '@prisma/client';

// Extended types with relations
export interface RoomWithDetails extends Room {
  creator: User;
  participants: ParticipantWithUser[];
  questions: QuestionWithOptions[];
  gameSession?: GameSession;
}

export interface QuestionWithOptions extends Question {
  options: Option[];
  room: Room;
}

export interface ParticipantWithUser extends Participant {
  user: User;
  room: Room;
}

export interface AnswerWithDetails extends Answer {
  user: User;
  question: Question;
  option: Option;
}

export interface GameSessionWithRoom extends GameSession {
  room: Room;
}

// Input types
export interface CreateUserInput {
  name: string;
  email?: string;
  avatar?: string;
}

export interface CreateGuestUserInput {
  name: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UpdateProfileInput {
  name?: string;
  avatar?: string;
}

export interface CreateRoomInput {
  name: string;
  description?: string;
  maxPlayers?: number;
}

export interface CreateQuestionInput {
  title: string;
  content: string;
  type?: 'MULTIPLE_CHOICE' | 'TRUE_FALSE';
  timeLimit?: number;
  points?: number;
  options: CreateOptionInput[];
}

export interface CreateOptionInput {
  content: string;
  isCorrect: boolean;
  order: number;
}

export interface JoinRoomInput {
  roomCode: string;
  nickname: string;
}

export interface SubmitAnswerInput {
  questionId: string;
  optionId: string;
  timeSpent: number;
}

// Response types
export interface AuthResponse {
  success: boolean;
  message: string;
  user?: User | null;
  token?: string | null;
}

export interface JoinRoomResponse {
  success: boolean;
  message: string;
  participant?: ParticipantWithUser;
}