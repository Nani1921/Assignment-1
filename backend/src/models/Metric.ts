import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../storage/db';

export interface MetricAttributes {
  id: number;
  service: string;
  endpoint: string;
  method: string;
  statusCode: number;
  latencyMs: number;
  timestamp: Date;
  error: boolean;
}

export type MetricCreation = Optional<MetricAttributes, 'id' | 'error' | 'timestamp'>;

export class Metric extends Model<MetricAttributes, MetricCreation> implements MetricAttributes {
  public id!: number;
  public service!: string;
  public endpoint!: string;
  public method!: string;
  public statusCode!: number;
  public latencyMs!: number;
  public timestamp!: Date;
  public error!: boolean;
}

Metric.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    service: { type: DataTypes.STRING, allowNull: false },
    endpoint: { type: DataTypes.STRING, allowNull: false },
    method: { type: DataTypes.STRING(8), allowNull: false },
    statusCode: { type: DataTypes.INTEGER, allowNull: false },
    latencyMs: { type: DataTypes.FLOAT, allowNull: false },
    timestamp: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    error: { type: DataTypes.BOOLEAN, defaultValue: false }
  },
  { sequelize, tableName: 'metrics', indexes: [{ fields: ['service', 'endpoint', 'timestamp'] }] }
);
