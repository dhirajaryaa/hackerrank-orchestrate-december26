# Agent evaluation

Input: `output.csv`
Cases checked: 500

## What the evaluator checks

- **Evidence:** every cited source ID must belong to the case; the plan must cite a request summary, eligible scopes, candidate outcome and secondary reports, ad limits, and funded deliveries.
- **Reasoning:** decision metrics must cover the case candidates, use the request secondary operator and limit, keep null pending values, and reconcile allocations to the budget.
- **Decision:** each funded placement must be an eligible, delivered campaign ad; allocations must respect scope caps, ad limits, and the shared cap; a secondary failure cannot be funded.
- **Comparisons:** a proposed test needs arms, a varied element, held-fixed controls, a decision rule, and internally consistent cost and timing fields.

## Verdicts

| Case | Verdict | Allocation | Evidence | Notes |
| --- | --- | --- | --- | --- |
| case_36 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_37 | PASS | 2 placement(s), $100 allocated, $30 held | 14 refs, 3 metric rows | All checks passed. |
| case_38 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | scope_329 has no separate scope cap; used the ad limit or budget. |
| case_41 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_43 | PASS | 1 placement(s), $160 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_44 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_46 | PASS | 1 placement(s), $135 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_47 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_48 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_49 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_50 | PASS | 2 placement(s), $115 allocated, $51 held | 14 refs, 3 metric rows | All checks passed. |
| case_52 | PASS | 1 placement(s), $150 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_54 | PASS | 1 placement(s), $71 allocated, $89 held | 10 refs, 2 metric rows | All checks passed. |
| case_55 | PASS | 1 placement(s), $60 allocated, $60 held | 10 refs, 2 metric rows | All checks passed. |
| case_57 | PASS | 1 placement(s), $145 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_58 | PASS | 1 placement(s), $120 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_59 | PASS | $0 allocated; $135 held | 8 refs, 2 metric rows | All checks passed. |
| case_60 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_61 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_62 | PASS | 1 placement(s), $62 allocated, $63 held | 11 refs, 2 metric rows | All checks passed. |
| case_63 | PASS | 1 placement(s), $62 allocated, $83 held | 10 refs, 2 metric rows | scope_345 has no separate scope cap; used the ad limit or budget. |
| case_64 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_65 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_67 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_68 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_70 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | scope_351 has no separate scope cap; used the ad limit or budget. |
| case_71 | PASS | 1 placement(s), $150 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_72 | PASS | 1 placement(s), $120 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_73 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_74 | PASS | 1 placement(s), $160 allocated, $0 held | 9 refs, 2 metric rows | scope_352 has no separate scope cap; used the ad limit or budget. |
| case_75 | PASS | 1 placement(s), $130 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_76 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_77 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_78 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_80 | PASS | 1 placement(s), $140 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_81 | PASS | 1 placement(s), $155 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_82 | PASS | 2 placement(s), $110 allocated, $15 held | 13 refs, 2 metric rows | All checks passed. |
| case_83 | PASS | 1 placement(s), $77 allocated, $78 held | 10 refs, 2 metric rows | All checks passed. |
| case_85 | PASS | 1 placement(s), $130 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_86 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_87 | PASS | 1 placement(s), $65 allocated, $65 held | 9 refs, 2 metric rows | All checks passed. |
| case_88 | PASS | 2 placement(s), $149 allocated, $17 held | 14 refs, 3 metric rows | All checks passed. |
| case_89 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_90 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_91 | PASS | 2 placement(s), $147 allocated, $27 held | 14 refs, 3 metric rows | All checks passed. |
| case_93 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_94 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_99 | PASS | 1 placement(s), $145 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_100 | PASS | 2 placement(s), $160 allocated, $0 held | 15 refs, 3 metric rows | All checks passed. |
| case_101 | PASS | 1 placement(s), $135 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_102 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_103 | PASS | 1 placement(s), $130 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_106 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_107 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_109 | PASS | 1 placement(s), $67 allocated, $68 held | 10 refs, 2 metric rows | scope_366 has no separate scope cap; used the ad limit or budget. |
| case_111 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_112 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_113 | PASS | 2 placement(s), $109 allocated, $65 held | 14 refs, 3 metric rows | All checks passed. |
| case_114 | PASS | 1 placement(s), $160 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_115 | PASS | 1 placement(s), $125 allocated, $0 held | 11 refs, 2 metric rows | scope_704 has no separate scope cap; used the ad limit or budget. |
| case_116 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | scope_373 has no separate scope cap; used the ad limit or budget. |
| case_117 | PASS | 1 placement(s), $135 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_118 | PASS | 1 placement(s), $77 allocated, $78 held | 9 refs, 2 metric rows | scope_376 has no separate scope cap; used the ad limit or budget. |
| case_119 | PASS | 1 placement(s), $65 allocated, $65 held | 10 refs, 2 metric rows | scope_377 has no separate scope cap; used the ad limit or budget. |
| case_121 | PASS | 2 placement(s), $122 allocated, $62 held | 14 refs, 3 metric rows | All checks passed. |
| case_122 | PASS | 2 placement(s), $139 allocated, $37 held | 14 refs, 3 metric rows | All checks passed. |
| case_123 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_124 | PASS | 1 placement(s), $72 allocated, $73 held | 10 refs, 2 metric rows | All checks passed. |
| case_126 | PASS | 1 placement(s), $145 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_127 | PASS | 1 placement(s), $145 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_128 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_129 | PASS | 1 placement(s), $70 allocated, $70 held | 9 refs, 2 metric rows | All checks passed. |
| case_131 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_132 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_133 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_134 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_135 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_138 | PASS | 2 placement(s), $135 allocated, $46 held | 14 refs, 3 metric rows | All checks passed. |
| case_139 | PASS | 1 placement(s), $80 allocated, $80 held | 9 refs, 2 metric rows | All checks passed. |
| case_140 | PASS | 1 placement(s), $145 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_141 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_142 | PASS | 1 placement(s), $160 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_143 | PASS | 2 placement(s), $145 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_145 | PASS | $0 allocated; $125 held | 8 refs, 2 metric rows | All checks passed. |
| case_147 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_148 | PASS | 1 placement(s), $60 allocated, $60 held | 11 refs, 2 metric rows | All checks passed. |
| case_149 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_150 | PASS | 2 placement(s), $97 allocated, $28 held | 15 refs, 3 metric rows | All checks passed. |
| case_151 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_152 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_153 | PASS | 2 placement(s), $153 allocated, $43 held | 14 refs, 3 metric rows | All checks passed. |
| case_155 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_156 | PASS | 2 placement(s), $97 allocated, $28 held | 15 refs, 3 metric rows | All checks passed. |
| case_157 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_158 | PASS | 1 placement(s), $155 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_160 | PASS | 1 placement(s), $135 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_161 | PASS | 1 placement(s), $125 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_162 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_164 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_165 | PASS | 2 placement(s), $125 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_166 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_168 | PASS | 1 placement(s), $72 allocated, $73 held | 10 refs, 2 metric rows | scope_404 has no separate scope cap; used the ad limit or budget. |
| case_169 | PASS | 1 placement(s), $120 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_170 | PASS | 1 placement(s), $140 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_171 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_172 | PASS | 1 placement(s), $77 allocated, $78 held | 10 refs, 2 metric rows | All checks passed. |
| case_173 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_175 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_176 | PASS | 1 placement(s), $160 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_177 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_178 | PASS | 1 placement(s), $120 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_179 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | scope_409 has no separate scope cap; used the ad limit or budget. |
| case_180 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_182 | PASS | 2 placement(s), $133 allocated, $63 held | 14 refs, 3 metric rows | All checks passed. |
| case_183 | PASS | 1 placement(s), $125 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_184 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_188 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_189 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_190 | PASS | 1 placement(s), $135 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_191 | PASS | 1 placement(s), $75 allocated, $75 held | 11 refs, 2 metric rows | scope_757 has no separate scope cap; used the ad limit or budget. |
| case_192 | PASS | 1 placement(s), $150 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_193 | PASS | 1 placement(s), $135 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_195 | PASS | 2 placement(s), $150 allocated, $10 held | 15 refs, 3 metric rows | All checks passed. |
| case_196 | PASS | 1 placement(s), $160 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_197 | PASS | 1 placement(s), $69 allocated, $86 held | 10 refs, 2 metric rows | scope_417 has no separate scope cap; used the ad limit or budget. |
| case_198 | PASS | 1 placement(s), $160 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_199 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_200 | PASS | 1 placement(s), $160 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_201 | PASS | 2 placement(s), $115 allocated, $45 held | 15 refs, 3 metric rows | All checks passed. |
| case_202 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_205 | PASS | 2 placement(s), $140 allocated, $0 held | 15 refs, 3 metric rows | scope_1393 has no separate scope cap; used the ad limit or budget. |
| case_207 | PASS | 2 placement(s), $105 allocated, $15 held | 13 refs, 2 metric rows | All checks passed. |
| case_208 | PASS | 1 placement(s), $145 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_209 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_210 | PASS | 1 placement(s), $62 allocated, $63 held | 10 refs, 2 metric rows | scope_427 has no separate scope cap; used the ad limit or budget. |
| case_211 | PASS | 1 placement(s), $125 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_212 | PASS | 2 placement(s), $112 allocated, $43 held | 15 refs, 3 metric rows | All checks passed. |
| case_213 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_214 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_215 | PASS | 1 placement(s), $160 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_216 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_217 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_218 | PASS | 1 placement(s), $160 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_219 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_221 | PASS | 2 placement(s), $115 allocated, $15 held | 13 refs, 2 metric rows | All checks passed. |
| case_222 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_224 | PASS | 2 placement(s), $120 allocated, $10 held | 15 refs, 3 metric rows | scope_1398 has no separate scope cap; used the ad limit or budget. |
| case_225 | PASS | 1 placement(s), $75 allocated, $75 held | 10 refs, 2 metric rows | All checks passed. |
| case_226 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_227 | PASS | 1 placement(s), $77 allocated, $78 held | 9 refs, 2 metric rows | All checks passed. |
| case_228 | PASS | 1 placement(s), $145 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_229 | PASS | 1 placement(s), $135 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_231 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | scope_438 has no separate scope cap; used the ad limit or budget. |
| case_232 | PASS | 1 placement(s), $67 allocated, $68 held | 10 refs, 2 metric rows | All checks passed. |
| case_233 | PASS | 2 placement(s), $171 allocated, $44 held | 14 refs, 3 metric rows | All checks passed. |
| case_234 | PASS | 1 placement(s), $145 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_235 | PASS | 1 placement(s), $65 allocated, $65 held | 10 refs, 2 metric rows | scope_442 has no separate scope cap; used the ad limit or budget. |
| case_236 | PASS | 1 placement(s), $130 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_237 | PASS | 1 placement(s), $135 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_238 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_240 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_241 | PASS | 1 placement(s), $140 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_242 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_243 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_244 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_245 | PASS | $0 allocated; $150 held | 8 refs, 2 metric rows | All checks passed. |
| case_246 | PASS | 1 placement(s), $125 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_247 | PASS | 1 placement(s), $53 allocated, $67 held | 10 refs, 2 metric rows | All checks passed. |
| case_249 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_250 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_251 | PASS | 1 placement(s), $160 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_253 | PASS | 1 placement(s), $145 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_254 | PASS | 1 placement(s), $80 allocated, $80 held | 9 refs, 2 metric rows | scope_454 has no separate scope cap; used the ad limit or budget. |
| case_255 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_256 | PASS | 2 placement(s), $95 allocated, $25 held | 14 refs, 3 metric rows | All checks passed. |
| case_257 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_258 | PASS | 2 placement(s), $105 allocated, $35 held | 14 refs, 3 metric rows | All checks passed. |
| case_260 | PASS | 1 placement(s), $60 allocated, $60 held | 10 refs, 2 metric rows | All checks passed. |
| case_261 | PASS | 2 placement(s), $95 allocated, $25 held | 14 refs, 3 metric rows | All checks passed. |
| case_263 | PASS | 1 placement(s), $67 allocated, $68 held | 10 refs, 2 metric rows | scope_459 has no separate scope cap; used the ad limit or budget. |
| case_264 | PASS | 2 placement(s), $140 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_265 | PASS | 2 placement(s), $110 allocated, $40 held | 15 refs, 3 metric rows | All checks passed. |
| case_266 | PASS | 2 placement(s), $100 allocated, $30 held | 15 refs, 3 metric rows | All checks passed. |
| case_267 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_268 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_270 | PASS | 1 placement(s), $135 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_272 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_273 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_274 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_275 | PASS | 1 placement(s), $130 allocated, $25 held | 8 refs, 2 metric rows | All checks passed. |
| case_276 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_277 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_281 | PASS | 1 placement(s), $62 allocated, $63 held | 10 refs, 2 metric rows | scope_469 has no separate scope cap; used the ad limit or budget. |
| case_282 | PASS | $0 allocated; $150 held | 8 refs, 2 metric rows | All checks passed. |
| case_283 | PASS | 1 placement(s), $160 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_285 | PASS | 1 placement(s), $155 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_287 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_288 | PASS | 1 placement(s), $145 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_289 | PASS | 1 placement(s), $125 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_290 | PASS | 1 placement(s), $80 allocated, $80 held | 11 refs, 2 metric rows | All checks passed. |
| case_291 | PASS | $0 allocated; $160 held | 8 refs, 2 metric rows | All checks passed. |
| case_293 | PASS | 2 placement(s), $120 allocated, $0 held | 14 refs, 3 metric rows | All checks passed. |
| case_294 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_295 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_296 | PASS | 1 placement(s), $155 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_297 | PASS | 1 placement(s), $160 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_298 | PASS | 1 placement(s), $75 allocated, $75 held | 9 refs, 2 metric rows | scope_477 has no separate scope cap; used the ad limit or budget. |
| case_299 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_300 | PASS | 1 placement(s), $140 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_302 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_303 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_304 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_305 | PASS | 1 placement(s), $120 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_306 | PASS | 1 placement(s), $140 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_307 | PASS | 1 placement(s), $75 allocated, $85 held | 10 refs, 2 metric rows | All checks passed. |
| case_308 | PASS | 1 placement(s), $55 allocated, $65 held | 10 refs, 2 metric rows | All checks passed. |
| case_309 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_311 | PASS | 1 placement(s), $60 allocated, $60 held | 9 refs, 2 metric rows | All checks passed. |
| case_312 | PASS | 1 placement(s), $145 allocated, $0 held | 11 refs, 2 metric rows | scope_838 has no separate scope cap; used the ad limit or budget. |
| case_313 | PASS | 2 placement(s), $160 allocated, $0 held | 15 refs, 3 metric rows | All checks passed. |
| case_314 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_315 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_316 | PASS | 1 placement(s), $140 allocated, $0 held | 12 refs, 3 metric rows | All checks passed. |
| case_317 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_318 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_319 | PASS | 2 placement(s), $155 allocated, $0 held | 15 refs, 3 metric rows | scope_1406 has no separate scope cap; used the ad limit or budget. |
| case_320 | PASS | 2 placement(s), $140 allocated, $10 held | 15 refs, 3 metric rows | scope_1407 has no separate scope cap; used the ad limit or budget. |
| case_322 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_323 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_325 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_326 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_327 | PASS | 1 placement(s), $60 allocated, $60 held | 9 refs, 2 metric rows | All checks passed. |
| case_328 | PASS | 2 placement(s), $150 allocated, $0 held | 15 refs, 3 metric rows | scope_1409 has no separate scope cap; used the ad limit or budget. |
| case_329 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_330 | PASS | 2 placement(s), $102 allocated, $33 held | 15 refs, 3 metric rows | All checks passed. |
| case_331 | PASS | 1 placement(s), $120 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_332 | PASS | 2 placement(s), $105 allocated, $15 held | 13 refs, 2 metric rows | All checks passed. |
| case_333 | PASS | 2 placement(s), $135 allocated, $15 held | 13 refs, 2 metric rows | scope_1413 has no separate scope cap; used the ad limit or budget. |
| case_334 | PASS | 2 placement(s), $102 allocated, $33 held | 14 refs, 3 metric rows | All checks passed. |
| case_335 | PASS | 1 placement(s), $75 allocated, $75 held | 11 refs, 2 metric rows | All checks passed. |
| case_336 | PASS | 1 placement(s), $140 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_337 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_339 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_340 | PASS | 1 placement(s), $145 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_342 | PASS | 1 placement(s), $135 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_343 | PASS | $0 allocated; $160 held | 8 refs, 2 metric rows | All checks passed. |
| case_346 | PASS | $0 allocated; $125 held | 8 refs, 2 metric rows | All checks passed. |
| case_347 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_348 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | scope_506 has no separate scope cap; used the ad limit or budget. |
| case_349 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_350 | PASS | 1 placement(s), $160 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_351 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_352 | PASS | 2 placement(s), $144 allocated, $71 held | 14 refs, 3 metric rows | All checks passed. |
| case_353 | PASS | 2 placement(s), $105 allocated, $35 held | 15 refs, 3 metric rows | All checks passed. |
| case_354 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_355 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_358 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_359 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_360 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | scope_511 has no separate scope cap; used the ad limit or budget. |
| case_361 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_362 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_364 | PASS | 1 placement(s), $155 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_365 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_366 | PASS | 1 placement(s), $72 allocated, $73 held | 10 refs, 2 metric rows | scope_517 has no separate scope cap; used the ad limit or budget. |
| case_367 | PASS | 1 placement(s), $65 allocated, $65 held | 11 refs, 2 metric rows | All checks passed. |
| case_370 | PASS | 1 placement(s), $80 allocated, $80 held | 11 refs, 2 metric rows | scope_884 has no separate scope cap; used the ad limit or budget. |
| case_371 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_372 | PASS | 1 placement(s), $150 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_374 | PASS | 2 placement(s), $170 allocated, $37 held | 14 refs, 3 metric rows | All checks passed. |
| case_375 | PASS | 2 placement(s), $130 allocated, $15 held | 13 refs, 2 metric rows | All checks passed. |
| case_376 | PASS | 1 placement(s), $140 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_377 | PASS | 1 placement(s), $130 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_378 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_379 | PASS | 1 placement(s), $125 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_380 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_382 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_383 | PASS | 2 placement(s), $120 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_384 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_385 | PASS | 1 placement(s), $65 allocated, $65 held | 11 refs, 2 metric rows | All checks passed. |
| case_386 | PASS | 2 placement(s), $140 allocated, $0 held | 13 refs, 2 metric rows | scope_1419 has no separate scope cap; used the ad limit or budget. scope_1420 has no separate scope cap; used the ad limit or budget. |
| case_387 | PASS | 1 placement(s), $160 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_388 | PASS | 1 placement(s), $120 allocated, $0 held | 12 refs, 2 metric rows | All checks passed. |
| case_389 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_390 | PASS | 1 placement(s), $75 allocated, $75 held | 9 refs, 2 metric rows | All checks passed. |
| case_391 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_392 | PASS | 2 placement(s), $125 allocated, $15 held | 13 refs, 2 metric rows | All checks passed. |
| case_393 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_394 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_395 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_396 | PASS | 2 placement(s), $95 allocated, $25 held | 15 refs, 3 metric rows | All checks passed. |
| case_397 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_398 | PASS | 1 placement(s), $125 allocated, $0 held | 11 refs, 2 metric rows | scope_900 has no separate scope cap; used the ad limit or budget. |
| case_399 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_400 | PASS | 1 placement(s), $120 allocated, $0 held | 11 refs, 2 metric rows | scope_902 has no separate scope cap; used the ad limit or budget. |
| case_401 | PASS | 2 placement(s), $120 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_402 | PASS | 2 placement(s), $135 allocated, $10 held | 15 refs, 3 metric rows | All checks passed. |
| case_404 | PASS | 2 placement(s), $145 allocated, $0 held | 15 refs, 3 metric rows | All checks passed. |
| case_406 | PASS | 1 placement(s), $72 allocated, $73 held | 10 refs, 2 metric rows | All checks passed. |
| case_407 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_408 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | scope_536 has no separate scope cap; used the ad limit or budget. |
| case_409 | PASS | 1 placement(s), $120 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_411 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_412 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_413 | PASS | 1 placement(s), $160 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_414 | PASS | 2 placement(s), $143 allocated, $41 held | 14 refs, 3 metric rows | All checks passed. |
| case_415 | PASS | 1 placement(s), $145 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_416 | PASS | 2 placement(s), $125 allocated, $15 held | 13 refs, 2 metric rows | scope_1429 has no separate scope cap; used the ad limit or budget. scope_1430 has no separate scope cap; used the ad limit or budget. |
| case_417 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | scope_540 has no separate scope cap; used the ad limit or budget. |
| case_418 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_419 | PASS | 2 placement(s), $95 allocated, $25 held | 15 refs, 3 metric rows | All checks passed. |
| case_421 | PASS | 1 placement(s), $140 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_422 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | scope_547 has no separate scope cap; used the ad limit or budget. |
| case_423 | PASS | 1 placement(s), $70 allocated, $70 held | 11 refs, 2 metric rows | All checks passed. |
| case_424 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_425 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_426 | PASS | 2 placement(s), $135 allocated, $46 held | 14 refs, 3 metric rows | All checks passed. |
| case_427 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_429 | PASS | $0 allocated; $140 held | 6 refs, 2 metric rows | All checks passed. |
| case_430 | PASS | 2 placement(s), $107 allocated, $38 held | 15 refs, 3 metric rows | All checks passed. |
| case_431 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_432 | PASS | 1 placement(s), $67 allocated, $68 held | 10 refs, 2 metric rows | scope_552 has no separate scope cap; used the ad limit or budget. |
| case_433 | PASS | 1 placement(s), $110 allocated, $30 held | 7 refs, 1 metric rows | All checks passed. |
| case_434 | PASS | 1 placement(s), $140 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_435 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_436 | PASS | 1 placement(s), $72 allocated, $73 held | 11 refs, 2 metric rows | scope_920 has no separate scope cap; used the ad limit or budget. |
| case_437 | PASS | 1 placement(s), $160 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_438 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_440 | PASS | 1 placement(s), $65 allocated, $80 held | 10 refs, 2 metric rows | scope_556 has no separate scope cap; used the ad limit or budget. |
| case_441 | PASS | 2 placement(s), $95 allocated, $25 held | 14 refs, 3 metric rows | All checks passed. |
| case_442 | PASS | 2 placement(s), $100 allocated, $20 held | 14 refs, 3 metric rows | All checks passed. |
| case_443 | PASS | 1 placement(s), $140 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_444 | PASS | 2 placement(s), $95 allocated, $25 held | 15 refs, 3 metric rows | All checks passed. |
| case_446 | PASS | 2 placement(s), $122 allocated, $54 held | 14 refs, 3 metric rows | All checks passed. |
| case_447 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_448 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_449 | PASS | 1 placement(s), $125 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_450 | PASS | 1 placement(s), $160 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_451 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_452 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_453 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | scope_558 has no separate scope cap; used the ad limit or budget. |
| case_454 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_455 | PASS | 1 placement(s), $120 allocated, $0 held | 12 refs, 2 metric rows | All checks passed. |
| case_456 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_457 | PASS | 1 placement(s), $150 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_458 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_459 | PASS | 1 placement(s), $110 allocated, $30 held | 9 refs, 2 metric rows | All checks passed. |
| case_460 | PASS | 1 placement(s), $155 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_461 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | scope_560 has no separate scope cap; used the ad limit or budget. |
| case_462 | PASS | 1 placement(s), $62 allocated, $63 held | 11 refs, 2 metric rows | scope_939 has no separate scope cap; used the ad limit or budget. |
| case_463 | PASS | 2 placement(s), $97 allocated, $28 held | 15 refs, 3 metric rows | All checks passed. |
| case_464 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_465 | PASS | 2 placement(s), $145 allocated, $10 held | 15 refs, 3 metric rows | scope_1432 has no separate scope cap; used the ad limit or budget. |
| case_466 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | scope_562 has no separate scope cap; used the ad limit or budget. |
| case_467 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_468 | PASS | 1 placement(s), $155 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_469 | PASS | 1 placement(s), $155 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_470 | PASS | $0 allocated; $135 held | 8 refs, 2 metric rows | All checks passed. |
| case_471 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_472 | PASS | 2 placement(s), $97 allocated, $28 held | 14 refs, 3 metric rows | All checks passed. |
| case_473 | PASS | 1 placement(s), $77 allocated, $78 held | 11 refs, 2 metric rows | scope_952 has no separate scope cap; used the ad limit or budget. |
| case_474 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_477 | PASS | 1 placement(s), $57 allocated, $73 held | 10 refs, 2 metric rows | scope_568 has no separate scope cap; used the ad limit or budget. |
| case_479 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_480 | PASS | 1 placement(s), $135 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_481 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | scope_572 has no separate scope cap; used the ad limit or budget. |
| case_482 | PASS | 1 placement(s), $67 allocated, $68 held | 10 refs, 2 metric rows | All checks passed. |
| case_483 | PASS | 1 placement(s), $145 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_484 | PASS | 1 placement(s), $140 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_485 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_486 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_487 | PASS | 1 placement(s), $60 allocated, $60 held | 9 refs, 2 metric rows | scope_576 has no separate scope cap; used the ad limit or budget. |
| case_488 | PASS | 1 placement(s), $155 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_490 | PASS | 2 placement(s), $163 allocated, $41 held | 14 refs, 3 metric rows | All checks passed. |
| case_491 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_492 | PASS | 1 placement(s), $77 allocated, $78 held | 11 refs, 2 metric rows | All checks passed. |
| case_494 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_495 | PASS | 2 placement(s), $120 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_497 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | scope_581 has no separate scope cap; used the ad limit or budget. |
| case_498 | PASS | 1 placement(s), $72 allocated, $73 held | 9 refs, 2 metric rows | All checks passed. |
| case_499 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_500 | PASS | 2 placement(s), $130 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_501 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_502 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_503 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_505 | PASS | 2 placement(s), $110 allocated, $40 held | 15 refs, 3 metric rows | All checks passed. |
| case_507 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_510 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_512 | PASS | 2 placement(s), $97 allocated, $28 held | 14 refs, 3 metric rows | All checks passed. |
| case_513 | PASS | 1 placement(s), $135 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_514 | PASS | 1 placement(s), $62 allocated, $63 held | 11 refs, 2 metric rows | All checks passed. |
| case_515 | PASS | 2 placement(s), $150 allocated, $0 held | 13 refs, 2 metric rows | scope_1437 has no separate scope cap; used the ad limit or budget. |
| case_516 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_517 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_518 | PASS | $0 allocated; $160 held | 8 refs, 2 metric rows | All checks passed. |
| case_519 | PASS | 1 placement(s), $140 allocated, $0 held | 12 refs, 3 metric rows | All checks passed. |
| case_520 | PASS | 1 placement(s), $60 allocated, $70 held | 10 refs, 2 metric rows | scope_596 has no separate scope cap; used the ad limit or budget. |
| case_521 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_522 | PASS | 1 placement(s), $62 allocated, $63 held | 9 refs, 2 metric rows | scope_600 has no separate scope cap; used the ad limit or budget. |
| case_523 | PASS | 2 placement(s), $105 allocated, $15 held | 13 refs, 2 metric rows | All checks passed. |
| case_525 | PASS | 1 placement(s), $70 allocated, $70 held | 10 refs, 2 metric rows | All checks passed. |
| case_526 | PASS | 2 placement(s), $100 allocated, $30 held | 15 refs, 3 metric rows | All checks passed. |
| case_528 | PASS | 1 placement(s), $130 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_529 | PASS | 2 placement(s), $97 allocated, $28 held | 14 refs, 3 metric rows | All checks passed. |
| case_531 | PASS | 1 placement(s), $140 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_532 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_533 | PASS | 2 placement(s), $150 allocated, $10 held | 15 refs, 3 metric rows | scope_1442 has no separate scope cap; used the ad limit or budget. |
| case_534 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_535 | PASS | 1 placement(s), $140 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_536 | PASS | 1 placement(s), $140 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_537 | PASS | 2 placement(s), $100 allocated, $30 held | 14 refs, 3 metric rows | All checks passed. |
| case_538 | PASS | 1 placement(s), $135 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_539 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_541 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_542 | PASS | 1 placement(s), $140 allocated, $0 held | 8 refs, 2 metric rows | scope_606 has no separate scope cap; used the ad limit or budget. |
| case_543 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_544 | PASS | 1 placement(s), $150 allocated, $0 held | 11 refs, 2 metric rows | scope_1006 has no separate scope cap; used the ad limit or budget. |
| case_545 | PASS | 1 placement(s), $65 allocated, $65 held | 9 refs, 2 metric rows | All checks passed. |
| case_546 | PASS | 2 placement(s), $107 allocated, $38 held | 14 refs, 3 metric rows | All checks passed. |
| case_547 | PASS | 1 placement(s), $155 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_548 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | scope_609 has no separate scope cap; used the ad limit or budget. |
| case_550 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_551 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_552 | PASS | 2 placement(s), $105 allocated, $35 held | 15 refs, 3 metric rows | All checks passed. |
| case_553 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_554 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | scope_617 has no separate scope cap; used the ad limit or budget. |
| case_555 | PASS | 1 placement(s), $70 allocated, $70 held | 9 refs, 2 metric rows | All checks passed. |
| case_556 | PASS | 2 placement(s), $107 allocated, $38 held | 15 refs, 3 metric rows | All checks passed. |
| case_557 | PASS | 1 placement(s), $62 allocated, $63 held | 11 refs, 2 metric rows | All checks passed. |
| case_559 | PASS | 1 placement(s), $62 allocated, $63 held | 9 refs, 2 metric rows | All checks passed. |
| case_561 | PASS | 1 placement(s), $145 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_562 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_565 | PASS | 1 placement(s), $120 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_567 | PASS | 1 placement(s), $155 allocated, $0 held | 11 refs, 2 metric rows | scope_1025 has no separate scope cap; used the ad limit or budget. |
| case_568 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_569 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_570 | PASS | 1 placement(s), $130 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_571 | PASS | 1 placement(s), $67 allocated, $68 held | 10 refs, 2 metric rows | scope_628 has no separate scope cap; used the ad limit or budget. |
| case_572 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_573 | PASS | 1 placement(s), $145 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_574 | PASS | 1 placement(s), $150 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_575 | PASS | 2 placement(s), $110 allocated, $40 held | 14 refs, 3 metric rows | All checks passed. |
| case_576 | PASS | 1 placement(s), $67 allocated, $68 held | 11 refs, 2 metric rows | All checks passed. |
| case_577 | PASS | 1 placement(s), $125 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_578 | PASS | 1 placement(s), $70 allocated, $70 held | 10 refs, 2 metric rows | All checks passed. |
| case_579 | PASS | 1 placement(s), $140 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_580 | PASS | 1 placement(s), $160 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_581 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_582 | PASS | 1 placement(s), $150 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_584 | PASS | 2 placement(s), $115 allocated, $45 held | 14 refs, 3 metric rows | All checks passed. |
| case_585 | PASS | 2 placement(s), $110 allocated, $40 held | 14 refs, 3 metric rows | All checks passed. |
| case_586 | PASS | 1 placement(s), $73 allocated, $82 held | 10 refs, 2 metric rows | scope_638 has no separate scope cap; used the ad limit or budget. |
| case_587 | PASS | 1 placement(s), $135 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_588 | PASS | 1 placement(s), $125 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_589 | PASS | 1 placement(s), $125 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_590 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_591 | PASS | 2 placement(s), $112 allocated, $43 held | 14 refs, 3 metric rows | All checks passed. |
| case_592 | PASS | 2 placement(s), $147 allocated, $57 held | 14 refs, 3 metric rows | All checks passed. |
| case_593 | PASS | 1 placement(s), $130 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_595 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_596 | PASS | 1 placement(s), $160 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_597 | PASS | 1 placement(s), $62 allocated, $63 held | 9 refs, 2 metric rows | All checks passed. |
| case_598 | PASS | 2 placement(s), $142 allocated, $65 held | 14 refs, 3 metric rows | All checks passed. |
| case_599 | PASS | 1 placement(s), $135 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_600 | PASS | 2 placement(s), $130 allocated, $10 held | 15 refs, 3 metric rows | scope_1446 has no separate scope cap; used the ad limit or budget. |
| case_601 | PASS | 1 placement(s), $130 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_602 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_603 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_604 | PASS | 1 placement(s), $150 allocated, $0 held | 9 refs, 2 metric rows | scope_644 has no separate scope cap; used the ad limit or budget. |
| case_605 | PASS | 2 placement(s), $107 allocated, $38 held | 14 refs, 3 metric rows | All checks passed. |
| case_606 | PASS | 1 placement(s), $125 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_607 | PASS | 1 placement(s), $155 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_608 | PASS | 1 placement(s), $145 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_609 | PASS | 1 placement(s), $65 allocated, $65 held | 9 refs, 2 metric rows | All checks passed. |
| case_610 | PASS | 1 placement(s), $155 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_611 | PASS | 1 placement(s), $125 allocated, $0 held | 13 refs, 4 metric rows | All checks passed. |
| case_612 | PASS | 1 placement(s), $145 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_613 | PASS | 1 placement(s), $145 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_614 | PASS | 1 placement(s), $116 allocated, $19 held | 10 refs, 2 metric rows | All checks passed. |
| case_617 | PASS | 1 placement(s), $125 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_618 | PASS | 2 placement(s), $160 allocated, $0 held | 15 refs, 3 metric rows | scope_1447 has no separate scope cap; used the ad limit or budget. |
| case_619 | PASS | 1 placement(s), $80 allocated, $80 held | 9 refs, 2 metric rows | All checks passed. |
| case_620 | PASS | 2 placement(s), $105 allocated, $35 held | 14 refs, 3 metric rows | All checks passed. |
| case_621 | PASS | 1 placement(s), $120 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_622 | PASS | 1 placement(s), $130 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_624 | PASS | 1 placement(s), $150 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_625 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_626 | PASS | $0 allocated; $160 held | 8 refs, 2 metric rows | All checks passed. |
| case_627 | PASS | 1 placement(s), $130 allocated, $0 held | 13 refs, 2 metric rows | All checks passed. |
| case_628 | PASS | 2 placement(s), $150 allocated, $10 held | 15 refs, 3 metric rows | All checks passed. |
| case_629 | PASS | 1 placement(s), $77 allocated, $78 held | 11 refs, 2 metric rows | All checks passed. |
| case_631 | PASS | 2 placement(s), $130 allocated, $0 held | 15 refs, 3 metric rows | scope_1451 has no separate scope cap; used the ad limit or budget. |
| case_632 | PASS | 1 placement(s), $155 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_634 | PASS | 1 placement(s), $155 allocated, $0 held | 9 refs, 2 metric rows | scope_653 has no separate scope cap; used the ad limit or budget. |
| case_635 | PASS | 1 placement(s), $130 allocated, $0 held | 9 refs, 2 metric rows | All checks passed. |
| case_638 | PASS | 1 placement(s), $150 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_639 | PASS | 1 placement(s), $150 allocated, $0 held | 11 refs, 2 metric rows | All checks passed. |
| case_640 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_641 | PASS | 1 placement(s), $120 allocated, $0 held | 8 refs, 2 metric rows | All checks passed. |
| case_642 | PASS | 1 placement(s), $140 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |
| case_643 | PASS | 1 placement(s), $140 allocated, $0 held | 10 refs, 2 metric rows | All checks passed. |

**Summary:** 500 cases: 500 pass, 0 warn, 0 fail.
