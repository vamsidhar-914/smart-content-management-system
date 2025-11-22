import { PrismaClient, Role } from "../generated/prisma";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  try {
    // Create admin user
    const passwordHash = await bcrypt.hash('admin123', 10);
    
    const admin = await prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {},
      create: {
        email: 'admin@example.com',
        passwordHash,
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN' as Role,
      },
    });
    
    console.log('Admin user created:', admin.email);
    
    // Create editor user
    const editorPasswordHash = await bcrypt.hash('editor123', 10);
    
    const editor = await prisma.user.upsert({
      where: { email: 'editor@example.com' },
      update: {},
      create: {
        email: 'editor@example.com',
        passwordHash: editorPasswordHash,
        firstName: 'Editor',
        lastName: 'User',
        role: 'EDITOR' as Role,
      },
    });
    
    console.log('Editor user created:', editor.email);
    
    // Create viewer user
    const viewerPasswordHash = await bcrypt.hash('viewer123', 10);
    
    const viewer = await prisma.user.upsert({
      where: { email: 'viewer@example.com' },
      update: {},
      create: {
        email: 'viewer@example.com',
        passwordHash: viewerPasswordHash,
        firstName: 'Viewer',
        lastName: 'User',
        role: 'VIEWER' as Role,
      },
    });
    
    console.log('Viewer user created:', viewer.email);
    
    // Create sample tags
    const tags = [
      'Technology',
      'Business',
      'Health',
      'Science',
      'Education',
    ];
    
    for (const tagName of tags) {
      await prisma.tag.upsert({
        where: { name: tagName },
        update: {},
        create: { name: tagName },
      });
      console.log(`Tag created: ${tagName}`);
    }
    
    // Create sample content for the editor
    const sampleContent = await prisma.content.upsert({
      where: { 
        // Since we can't have a unique constraint other than id, 
        // we'll check for a specific title from this editor
        id: '1' // This won't match, so it will create a new record
      },
      update: {},
      create: {
        title: 'Introduction to Smart Content Management',
        content: `
# Smart Content Management Systems

Content Management Systems have evolved significantly over the past decade. Modern CMSs are not just about storing and displaying content, but about providing intelligent features that enhance the content creation and consumption experience.

## Key Features of Modern CMSs

1. **Intelligent Content Analysis**: Smart CMSs can analyze content to extract key points, generate summaries, and provide insights about readability and engagement potential.

2. **Personalization**: Advanced systems can tailor content to individual users based on their preferences, behavior, and demographics.

3. **Multi-channel Publishing**: Content can be automatically formatted and optimized for different platforms and devices.

4. **SEO Optimization**: Built-in tools help creators optimize their content for search engines without requiring technical expertise.

## The Role of AI in Content Management

Artificial Intelligence is transforming how we create, manage, and deliver content. AI can help with:

- Content categorization and tagging
- Automatic summarization
- Quality assessment
- Content recommendations
- Engagement prediction

## Future Trends

As we move forward, we expect to see more integration between content management systems and advanced AI capabilities, making it easier for content creators to produce high-quality, engaging content that resonates with their audience.
        `,
        authorId: editor.id,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      }
    });
    
    console.log('Sample content created:', sampleContent.title);

    // Analyze the sample content
    const contentAnalysis = await prisma.contentAnalysis.create({
      data: {
        contentId: sampleContent.id,
        summary: 'An overview of modern content management systems and their intelligent features, including AI capabilities and future trends.',
        keyPoints: [
          'Content Management Systems have evolved to include intelligent features',
          'Modern CMSs offer content analysis, personalization, and multi-channel publishing',
          'AI is transforming content management with automatic categorization and summarization',
          'Future trends point to deeper integration of AI capabilities in content systems'
        ],
        readingTimeMinutes: 3,
      },
    });

    console.log('Content analysis created for sample content');
    
    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });