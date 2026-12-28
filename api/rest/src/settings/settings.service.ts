import { Injectable } from '@nestjs/common';
import { plainToClass } from 'class-transformer';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { Setting, SettingsOptions } from './entities/setting.entity';
import settingsJson from '@db/settings.json';

const settings = plainToClass(Setting, settingsJson);

@Injectable()
export class SettingsService {
  private settings: Setting = settings;

  create(createSettingDto: CreateSettingDto) {
    return this.applySettings(createSettingDto);
  }

  findAll() {
    return this.settings;
  }

  findOne(id: number) {
    return `This action returns a #${id} setting`;
  }

  update(id: number, updateSettingDto: UpdateSettingDto) {
    return this.applySettings(updateSettingDto);
  }

  remove(id: number) {
    return `This action removes a #${id} setting`;
  }

  /**
   * Merges the submitted settings into the in-memory settings so the admin
   * toggles actually take effect instead of silently no-op'ing.
   */
  private applySettings(dto: Partial<Setting>) {
    if (dto?.options) {
      this.settings.options = {
        ...this.settings.options,
        ...dto.options,
      } as SettingsOptions;
    }
    if (dto?.language) {
      this.settings.language = dto.language;
    }
    this.settings.updated_at = new Date();
    return this.settings;
  }
}
