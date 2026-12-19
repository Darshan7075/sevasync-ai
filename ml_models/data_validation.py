import os
import pandas as pd

# Dataset path (relative to ml_models/)
DATA_PATH = "../sevasync-dashboard/public/community_reports_1000.csv"

print("\n===== SEVASYNC ML DATA AUDIT =====\n")

# Load dataset
df = pd.read_csv(DATA_PATH)

# Basic information
print("Dataset Shape:", df.shape)
print("\nColumn Names:")
print(df.columns.tolist())

print("\nMissing Values:")
print(df.isnull().sum())

print("\nUrgency Score Distribution:")
print(df["urgency_score"].value_counts().sort_index())

print("\nIssue Type Distribution:")
print(df["issue_type"].value_counts())

print("\nPeople Affected Statistics:")
print(df["people_affected"].describe())


# Check whether descriptions and issue labels agree
def check_description(row):
    issue = str(row["issue_type"]).lower()
    description = str(row["description"]).lower()
    return issue in description


df["label_matches_description"] = df.apply(check_description, axis=1)

print("\nDescription and Label Agreement:")
print(df["label_matches_description"].value_counts())

# Check urgency relationship
print("\nPeople vs Urgency Correlation:")
print(df[["people_affected", "urgency_score"]].corr())

# Save audit report
os.makedirs("reports", exist_ok=True)
df.to_csv("reports/data_audit.csv", index=False)

print("\nAudit completed successfully!")
print("Saved: reports/data_audit.csv")
