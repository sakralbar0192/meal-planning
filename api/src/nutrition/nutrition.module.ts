import { Module } from '@nestjs/common'
import { AmountGramsAiService } from './amount-grams-ai'
import { NutritionAiService } from './nutrition-ai'
import { NutritionAutofillService } from './nutrition-autofill'
import { NutritionReferenceStore } from './nutrition-reference.store'

@Module({
  providers: [
    NutritionAiService,
    NutritionAutofillService,
    NutritionReferenceStore,
    AmountGramsAiService,
  ],
  exports: [NutritionAutofillService, AmountGramsAiService],
})
export class NutritionModule {}
