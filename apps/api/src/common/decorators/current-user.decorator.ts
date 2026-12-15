import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '@stylehub/shared';

export interface RequestUser {
  id: string;
  email: string;
  role: UserRole;
  name: string;
}

export const CurrentUser = createParamDecorator(
  (data: keyof RequestUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user?: RequestUser }>();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
