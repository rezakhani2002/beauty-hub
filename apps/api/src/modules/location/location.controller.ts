import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { LocationService } from './location.service';

@Controller('locations')
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  /** GET /locations/provinces — List all provinces */
  @Get('provinces')
  async getProvinces() {
    const data = await this.locationService.getProvinces();
    return { success: true, data };
  }

  /** GET /locations/provinces/:id/cities — List cities in a province */
  @Get('provinces/:id/cities')
  async getCities(@Param('id', ParseIntPipe) provinceId: number) {
    const data = await this.locationService.getCities(provinceId);
    return { success: true, data };
  }

  /** GET /locations/cities/:id/districts — List districts in a city */
  @Get('cities/:id/districts')
  async getDistricts(@Param('id', ParseIntPipe) cityId: number) {
    const data = await this.locationService.getDistricts(cityId);
    return { success: true, data };
  }

  /** GET /locations/districts/:id/neighborhoods — List neighborhoods in a district */
  @Get('districts/:id/neighborhoods')
  async getNeighborhoods(@Param('id', ParseIntPipe) districtId: number) {
    const data = await this.locationService.getNeighborhoods(districtId);
    return { success: true, data };
  }

  /** GET /locations/search?q=... — Search across all location levels */
  @Get('search')
  async search(@Query('q') query: string) {
    if (!query || query.length < 2) {
      return { success: true, data: { provinces: [], cities: [], districts: [], neighborhoods: [] } };
    }
    const data = await this.locationService.search(query);
    return { success: true, data };
  }
}
