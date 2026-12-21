import { Module } from '@nestjs/common'
import { NutritionAiService } from './nutrition-ai'
import { NutritionAutofillService } from './nutrition-autofill'
import { NutritionReferenceStore } from './nutrition-reference.store'

@Module({
  providers: [NutritionAiService, NutritionAutofillService, NutritionReferenceStore],
  exports: [NutritionAutofillService],
})
export class NutritionModule {}
