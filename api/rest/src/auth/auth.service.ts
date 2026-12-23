import { Injectable, UnauthorizedException, ConflictException, BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Profile } from 'src/users/entities/profile.entity';

import {
  AuthResponse,
  ChangePasswordDto,
  ForgetPasswordDto,
  LoginDto,
  CoreResponse,
  RegisterDto,
  ResetPasswordDto,
  VerifyForgetPasswordDto,
  SocialLoginDto,
  OtpLoginDto,
  OtpResponse,
  VerifyOtpDto,
  OtpDto,
} from './dto/create-auth.dto';
import { User } from 'src/users/entities/user.entity';
import { Permission } from 'src/users/entities/permission.entity';
@Injectable()
export class AuthService {
 constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
    private jwtService: JwtService,
  ) {}

  private generateToken(user: User): string {
    const payload = {
      email: user.email,
      sub: user.id,
      permissions: user.permissions?.map(p => p.name) || [],
    };
    return this.jwtService.sign(payload);
  }

   private async determineRoleFromOrigin(origin: string): Promise<{ role: string; permissionName: string }> {
    // Check if request comes from admin frontend (port 3002) or shop frontend (port 3003)
    const adminUrl = process.env.ADMIN_FRONTEND_URL || 'http://localhost:3002';
    const shopUrl = process.env.SHOP_FRONTEND_URL || 'http://localhost:3003';

    if (origin && origin.includes('3002')) {
      return { role: 'store_owner', permissionName: 'store_owner' };
    } else if (origin && origin.includes('3003')) {
      return { role: 'customer', permissionName: 'customer' };
    }

    // Default fallback - analyze referer or host
    if (origin && (origin.includes('admin') || origin.includes('3002'))) {
      return { role: 'store_owner', permissionName: 'store_owner' };
    }

    // Default to customer for shop frontend
    return { role: 'customer', permissionName: 'customer' };
  }

  // ----------------------------   register ----------------------------
  async register(registerDto: RegisterDto, originDomain?: string): Promise<AuthResponse> {
  // Check if user already exists
  const existingUser = await this.userRepository.findOne({
    where: { email: registerDto.email },
  });

  if (existingUser) {
    throw new HttpException(
      {
        email: ['The email has already been taken.']
      },
      HttpStatus.UNPROCESSABLE_ENTITY
    );
  }

  // Determine role based on origin
  const { role, permissionName } = await this.determineRoleFromOrigin(originDomain || '');

  let permissions: Permission[] = [];

  if (role === 'store_owner') {
    // Find both store_owner and customer permissions
    const storeOwnerPermission = await this.permissionRepository.findOne({ where: { name: 'store_owner' } });
    const customerPermission = await this.permissionRepository.findOne({ where: { name: 'customer' } });

    if (!storeOwnerPermission || !customerPermission) {
      throw new BadRequestException('One or more permissions not found');
    }

    permissions = [storeOwnerPermission, customerPermission];
  } else {
    // Default: customer only
    const customerPermission = await this.permissionRepository.findOne({ where: { name: 'customer' } });

    if (!customerPermission) {
      throw new BadRequestException('Permission "customer" not found');
    }

    permissions = [customerPermission];
  }

  // Create profile
  const profile = this.profileRepository.create({
    bio: '',
    contact: '',
  });
  await this.profileRepository.save(profile);

  // Create user
  const user = this.userRepository.create({
    ...registerDto,
    profile,
    permissions,
    is_active: true,
    email_verified: false,
  });

  const savedUser = await this.userRepository.save(user);

  // Generate JWT token
  const token = this.generateToken(savedUser);

  return {
    token,
    permissions: savedUser.permissions?.map(p => p.name) || permissions.map(p => p.name),
    role,
  };
}

  // ----------------------------   login ----------------------------
  async login(loginInput: LoginDto): Promise<AuthResponse | CoreResponse> {
    const user = await this.userRepository.findOne({
      where: { email: loginInput.email },
      relations: ['permissions'],
    });

    if (!user) {
      return {
        success: false,
        message: 'email is wrong'
      } as CoreResponse;
    }

   
    
    const isPasswordValid = await bcrypt.compare(loginInput.password, user.password);
    
    if (!isPasswordValid) {
      return {
        success: false,
        message: 'password is wrong'
      } as CoreResponse;
    }

    if (!user.is_active) {
      return {
        success: false,
        message: 'form:error-account-disabled'
      };
    }

    // Generate JWT token
    const payload = { email: user.email, sub: user.id };
    const token = this.jwtService.sign(payload);

    // Determine user role
    const permissions = user.permissions.map(p => p.name);
    let role = 'customer';
    
    if (permissions.includes('super_admin')) {
      role = 'super_admin';
    } else if (permissions.includes('store_owner')) {
      role = 'store_owner';
    }

    return {
      token,
      permissions,
      role,
    };
  }

  // ----------------------------   changePassword ----------------------------
  async changePassword(
    changePasswordInput: ChangePasswordDto,
    userId: number,
  ): Promise<CoreResponse> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isOldPasswordValid = await bcrypt.compare(
      changePasswordInput.oldPassword,
      user.password,
    );

    if (!isOldPasswordValid) {
      throw new BadRequestException('Old password is incorrect');
    }

    const hashedNewPassword = await bcrypt.hash(changePasswordInput.newPassword, 12);
    
    await this.userRepository.update(userId, {
      password: hashedNewPassword,
    });

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }

  // ----------------------------   forgetPassword ---------------------------- 
  async forgetPassword(
    forgetPasswordInput: ForgetPasswordDto,
  ): Promise<CoreResponse> {
    const user = await this.userRepository.findOne({
      where: { email: forgetPasswordInput.email },
    });

    if (!user) {
      // Don't reveal if email exists for security
      return {
        success: true,
        message: 'If the email exists, a reset link has been sent',
      };
    }

    // Here you would typically:
    // 1. Generate a reset token
    // 2. Save it to database with expiration
    // 3. Send email with reset link
    
    console.log('Forget password request for:', forgetPasswordInput.email);

    return {
      success: true,
      message: 'If the email exists, a reset link has been sent',
    };
  }

  // ----------------------------   verifyForgetPasswordToken ---------------------------- 
  async verifyForgetPasswordToken(
    verifyForgetPasswordTokenInput: VerifyForgetPasswordDto,
  ): Promise<CoreResponse> {
    // Here you would verify the reset token from database
    console.log('Verify forget password token:', verifyForgetPasswordTokenInput);

    return {
      success: true,
      message: 'Token verified successfully',
    };
  }

  // ----------------------------   resetPassword ---------------------------- 
  async resetPassword(
    resetPasswordInput: ResetPasswordDto,
  ): Promise<CoreResponse> {
    // Here you would:
    // 1. Verify the reset token
    // 2. Update user password
    // 3. Invalidate the reset token
    
    const user = await this.userRepository.findOne({
      where: { email: resetPasswordInput.email },
    });

    if (!user) {
      throw new BadRequestException('Invalid reset request');
    }

    const hashedPassword = await bcrypt.hash(resetPasswordInput.password, 12);
    
    await this.userRepository.update(user.id, {
      password: hashedPassword,
    });

    return {
      success: true,
      message: 'Password reset successful',
    };
  }

  // ----------------------------   socialLogin ---------------------------- 
  async socialLogin(socialLoginDto: SocialLoginDto): Promise<AuthResponse> {
    // Implement social login logic here
    console.log('Social login:', socialLoginDto);
    
    // This is a placeholder implementation
    return {
      token: 'jwt_token_placeholder',
      permissions: ['customer'],
      role: 'customer',
    };
  }

  // ----------------------------   otpLogin ---------------------------- 
  async otpLogin(otpLoginDto: OtpLoginDto): Promise<AuthResponse> {
    // Implement OTP login logic here
    console.log('OTP login:', otpLoginDto);
    
    return {
      token: 'jwt_token_placeholder',
      permissions: ['customer'],
      role: 'customer',
    };
  }

  // ----------------------------   verifyOtpCode ---------------------------- 
  async verifyOtpCode(verifyOtpInput: VerifyOtpDto): Promise<CoreResponse> {
    console.log('Verify OTP:', verifyOtpInput);
    
    return {
      message: 'OTP verified successfully',
      success: true,
    };
  }

  // ----------------------------   sendOtpCode ---------------------------- 
  async sendOtpCode(otpInput: OtpDto): Promise<OtpResponse> {
    console.log('Send OTP:', otpInput);
    
    return {
      message: 'OTP sent successfully',
      success: true,
      id: '1',
      provider: 'sms',
      phone_number: otpInput.phone_number,
      is_contact_exist: true,
    };
  }

  // ----------------------------   me() ---------------------------- 
  async me(userId: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['permissions', 'profile'],

      // relations: ['permissions', 'profile', 'shops', 'address'],
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    delete user.password;

    return user;
  }

  // ----------------------------   validateUser ---------------------------- 
  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { email },
      relations: ['permissions'],
    });

    if (user && await bcrypt.compare(password, user.password)) {
      return user;
    }

    return null;
  }
}