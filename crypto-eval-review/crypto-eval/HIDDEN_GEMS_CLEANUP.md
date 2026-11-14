# Hidden Gems Functionality - Cleaned Up Structure

## Two Main Hidden Gems Locations

### 1. Hidden Gems Discovery Page (`/hidden-gems`)
**Location**: `client/src/pages/hidden-gems.tsx`
**Purpose**: Advanced hidden gem discovery with multiple strategies and custom criteria

**Features**:
- Quick strategy scans (DeFi, AI, RWA, GameFi, Layer2, Metaverse, DePIN, Memecoins, Privacy, Oracles)
- Custom criteria scanning (market cap, volume, rank filters)
- Real-time results with gem scoring
- Risk assessment and market metrics
- Export functionality

### 2. Evaluation Form Integration
**Location**: `client/src/components/evaluation-form.tsx`
**Purpose**: Load discovered gems directly into evaluation framework

**Features**:
- "Load from Hidden Gems" button
- Automatic project data population
- Seamless transition from discovery to evaluation
- Pre-filled market data and suggestions

## Consolidated API Endpoints

### Primary Hidden Gems API Routes:

1. **Quick Strategy Scan**
   ```
   GET /api/hidden-gems/quick/:strategy
   ```
   - Pre-configured scans for specific categories
   - Returns top 20 gems per strategy
   - Optimized criteria for each sector

2. **Custom Criteria Scan**
   ```
   GET /api/hidden-gems/scan
   ```
   - User-defined filtering parameters
   - Flexible market cap, volume, rank limits
   - Category-specific filtering

3. **Export Hidden Gems**
   ```
   GET /api/hidden-gems/export/:format
   ```
   - CSV export functionality
   - Comprehensive gem analysis data
   - Market metrics and risk assessment

## Hidden Gems Scoring Algorithm

### Core Gem Score Components (100 points):
- **Liquidity & Activity (40pts)**: Trading volume, exchange pairs, market depth
- **Momentum (30pts)**: Price trends, social sentiment, development activity  
- **Market Position (20pts)**: Market cap tier, competitive analysis, growth potential
- **Quality (10pts)**: Team verification, technology assessment, audit scores

### Risk Guardrails Integration:
- Auto-flag projects with supply unlock risks
- Liquidity threshold validation
- Development activity requirements
- Integration with main evaluation framework

## Data Sources & Integration:

### Primary APIs Used:
- **CoinMarketCap**: Market data, rankings, volume metrics
- **DEXScreener**: DEX trading data, liquidity analysis
- **CoinPaprika**: Project information, team data
- **CoinStats**: Advanced market analytics
- **GitHub**: Development activity metrics

### Cross-Platform Integration:
- Shared project database with main evaluation system
- Real-time market data synchronization
- Consistent risk assessment across platforms
- Unified scoring methodology

## User Workflow:

1. **Discovery**: Use Hidden Gems page to scan for opportunities
2. **Analysis**: Review gem scores, metrics, and risk assessments
3. **Selection**: Choose promising projects for detailed evaluation
4. **Evaluation**: Load selected gems into main evaluation framework
5. **Decision**: Complete comprehensive analysis with 100-point scoring

## Clean Architecture Benefits:

✅ **Consolidated Logic**: All gem discovery in single service
✅ **Unified API**: Consistent endpoints for all gem operations
✅ **Integrated Scoring**: Shared methodology with main framework
✅ **Risk Alignment**: Same guardrails across both systems
✅ **Data Consistency**: Single source of truth for project data

This cleaned structure eliminates redundancy while maintaining powerful gem discovery capabilities integrated seamlessly with the main evaluation framework.