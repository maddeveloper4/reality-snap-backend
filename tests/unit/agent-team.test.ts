import {
  addTeamMemberSchema,
  updateTeamMemberSchema,
} from '../../src/modules/agent/agent.validator';

describe('Unit: Agent Team & Agency Hierarchy Validator', () => {
  it('should validate valid team member addition payload', () => {
    const payload = {
      name: 'Rohan Sharma',
      role: 'junior_agent',
      email: 'rohan@apexrealty.com',
      phone: '+919876543210',
      designation: 'Commercial Property Associate',
      dealsClosed: 8,
    };

    const parsed = addTeamMemberSchema.parse(payload);
    expect(parsed.name).toBe('Rohan Sharma');
    expect(parsed.role).toBe('junior_agent');
    expect(parsed.dealsClosed).toBe(8);
  });

  it('should use default role if not specified', () => {
    const payload = {
      name: 'Priya Patel',
    };

    const parsed = addTeamMemberSchema.parse(payload);
    expect(parsed.name).toBe('Priya Patel');
    expect(parsed.role).toBe('associate');
    expect(parsed.dealsClosed).toBe(0);
  });

  it('should reject invalid role enum', () => {
    const payload = {
      name: 'Priya Patel',
      role: 'super_director',
    };

    expect(() => addTeamMemberSchema.parse(payload)).toThrow();
  });

  it('should validate partial update payload', () => {
    const parsed = updateTeamMemberSchema.parse({
      designation: 'Senior Lead Specialist',
      dealsClosed: 25,
    });

    expect(parsed.designation).toBe('Senior Lead Specialist');
    expect(parsed.dealsClosed).toBe(25);
  });
});
