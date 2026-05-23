CREATE TABLE "CustomClosure" (
    "id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomClosure_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CustomClosure_date_key" ON "CustomClosure"("date");