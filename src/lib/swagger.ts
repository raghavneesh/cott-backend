/**
 * Swagger/OpenAPI Configuration
 * Generates OpenAPI specification from JSDoc comments
 */

import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Cott Backend API',
      version: '1.0.0',
      description: 'API documentation for Cott Backend - Grocery Lists Management with Retailer Support',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from authentication endpoints',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false,
            },
            error: {
              type: 'string',
              example: 'Error message',
            },
          },
        },
        User: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com',
            },
            name: {
              type: 'string',
              example: 'John Doe',
            },
            picture: {
              type: 'string',
              format: 'uri',
              example: 'https://example.com/avatar.jpg',
            },
            userType: {
              type: 'string',
              enum: ['regular', 'retailer', 'admin'],
              example: 'regular',
            },
            retailerProfileId: {
              type: 'string',
              example: '507f1f77bcf86cd799439012',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        RetailerProfile: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '507f1f77bcf86cd799439012',
            },
            userId: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            businessName: {
              type: 'string',
              example: 'ABC Grocery Store',
            },
            address: {
              type: 'string',
              example: '123 Main St, City, State 12345',
            },
            phone: {
              type: 'string',
              example: '+1234567890',
            },
            uniqueSlug: {
              type: 'string',
              example: 'abc-grocery-store',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        List: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '507f1f77bcf86cd799439013',
            },
            name: {
              type: 'string',
              example: 'Weekly Groceries',
            },
            userId: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            items: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/ListItem',
              },
            },
            color: {
              type: 'string',
              pattern: '^#[0-9A-Fa-f]{6}$',
              example: '#FF5733',
            },
            icon: {
              type: 'string',
              example: 'shopping-cart',
            },
            isArchived: {
              type: 'boolean',
              example: false,
            },
            sharedWith: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/SharedUser',
              },
            },
            assignedRetailerId: {
              type: 'string',
              example: '507f1f77bcf86cd799439014',
            },
            retailerStatus: {
              type: 'string',
              enum: ['Received', 'Picking', 'Ready', 'Completed'],
              example: 'Received',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        ListItem: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'item_1234567890',
            },
            text: {
              type: 'string',
              example: 'Milk',
            },
            completed: {
              type: 'boolean',
              example: false,
            },
            order: {
              type: 'number',
              example: 0,
            },
            notes: {
              type: 'string',
              example: '2% milk preferred',
            },
            quantity: {
              type: 'number',
              example: 2,
            },
            category: {
              type: 'string',
              example: 'Dairy',
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
              example: 'medium',
            },
            markCompletedByRetailer: {
              type: 'boolean',
              example: false,
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        SharedUser: {
          type: 'object',
          properties: {
            userId: {
              type: 'string',
              example: '507f1f77bcf86cd799439015',
            },
            permission: {
              type: 'string',
              enum: ['read', 'write'],
              example: 'read',
            },
            sharedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: [
    './src/app/api/**/*.ts', // Path to API route files
  ],
};

export const swaggerSpec = swaggerJsdoc(options);

