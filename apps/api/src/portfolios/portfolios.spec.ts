import { publication } from './portfolios.module';
it('requires consent and approved image URLs', () => {
  const data = {
    title: 'Short cut',
    category: 'Hair',
    description: '',
    tags: [],
    photo: 'https://res.cloudinary.com/example/image/upload/v1/example.jpg',
  };
  expect(publication.safeParse(data).success).toBe(false);
  expect(publication.safeParse({ ...data, consent: true }).success).toBe(true);
  expect(
    publication.safeParse({
      ...data,
      consent: true,
      photo: 'javascript:invalid',
    }).success,
  ).toBe(false);
});
