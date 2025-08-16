import { GraphQLScalarType, Kind } from 'graphql';

const dateScalar = new GraphQLScalarType({
  name: 'DateTime',
  description: 'DateTime custom scalar type',
  serialize(value: any) {
    if (value instanceof Date) {
      return value.getTime();
    }
    throw Error('Value is not an instance of Date: ' + value);
  },
  parseValue(value: any) {
    if (typeof value === 'number') {
      return new Date(value);
    }
    throw new Error('Value is not a valid DateTime: ' + value);
  },
  parseLiteral(ast) {
    if (ast.kind === Kind.INT) {
      return new Date(parseInt(ast.value, 10));
    }
    return null;
  },
});

export const scalarResolvers = {
  DateTime: dateScalar,
};