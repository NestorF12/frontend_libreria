export type MockFn = jest.Mock<any, any[]>;

export type MockQueryBuilder = {
  select: MockFn;
  addSelect: MockFn;
  innerJoin: MockFn;
  leftJoin: MockFn;
  where: MockFn;
  andWhere: MockFn;
  orderBy: MockFn;
  setLock: MockFn;
  getMany: MockFn;
  getOne: MockFn;
  getRawMany: MockFn;
  getRawOne: MockFn;
  getCount: MockFn;
};

export type MockRepository<T = any> = Record<
  | 'find'
  | 'findOne'
  | 'findOneBy'
  | 'findBy'
  | 'create'
  | 'save'
  | 'update'
  | 'merge'
  | 'remove'
  | 'softRemove'
  | 'delete',
  MockFn
> & {
  createQueryBuilder: jest.Mock<MockQueryBuilder, any[]>;
};

export type MockService = Record<
  'create' | 'findAll' | 'findOne' | 'update' | 'remove',
  MockFn
> &
  Record<string, MockFn>;

export const createQueryBuilderMock = (): MockQueryBuilder => {
  const qb: MockQueryBuilder = {
    select: jest.fn(),
    addSelect: jest.fn(),
    innerJoin: jest.fn(),
    leftJoin: jest.fn(),
    where: jest.fn(),
    andWhere: jest.fn(),
    orderBy: jest.fn(),
    setLock: jest.fn(),
    getMany: jest.fn(),
    getOne: jest.fn(),
    getRawMany: jest.fn(),
    getRawOne: jest.fn(),
    getCount: jest.fn(),
  };

  qb.select.mockReturnValue(qb);
  qb.addSelect.mockReturnValue(qb);
  qb.innerJoin.mockReturnValue(qb);
  qb.leftJoin.mockReturnValue(qb);
  qb.where.mockReturnValue(qb);
  qb.andWhere.mockReturnValue(qb);
  qb.orderBy.mockReturnValue(qb);
  qb.setLock.mockReturnValue(qb);

  return qb;
};

export const createRepositoryMock = <T = any>(): MockRepository<T> => ({
  find: jest.fn(),
  findOne: jest.fn(),
  findOneBy: jest.fn(),
  findBy: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  update: jest.fn(),
  merge: jest.fn(),
  remove: jest.fn(),
  softRemove: jest.fn(),
  delete: jest.fn(),
  createQueryBuilder: jest.fn().mockReturnValue(createQueryBuilderMock()),
});

export const createServiceMock = (): MockService => ({
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
});